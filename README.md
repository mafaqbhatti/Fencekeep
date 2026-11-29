# Fencekeep

**The company brain that remembers *why*.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-fencekeep.vercel.app-111827?logo=vercel&logoColor=white)](https://fencekeep.vercel.app/)
![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)
![FalkorDB](https://img.shields.io/badge/Graph%20DB-FalkorDB-F97316)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)
![React 19](https://img.shields.io/badge/UI-React%2019-61DAFB?logo=react&logoColor=black)
![MCP](https://img.shields.io/badge/Protocol-MCP-6D28D9)
![Benchmark](https://img.shields.io/badge/Eval-34%2F40%20Strict%20(vs%2022%2F40%20RAG)-047857)

**Live Demo:** https://fencekeep.vercel.app/ *(no sign-up; switch between the **FalkorDB** and **Orbiton** workspaces in the sidebar)*

Engineering teams rarely lose their code — they lose the **context behind it**. Decisions settle inside Slack threads, PR reviews, Jira tickets, and design docs, then disappear as threads scroll away and engineers move on. Years later, someone refactors "weird" logic and triggers an outage.

**Fencekeep** ingests engineering activity (GitHub, Slack, Jira/Linear, ADRs, postmortems, runbooks, and org charts) into a multi-tenant **FalkorDB** knowledge graph. Every answer traces real graph relationships, backs claims with **code-verified verbatim quotes**, flags outdated assumptions (**drift**), and gates external writes behind human approval.

![How Fencekeep works: sources are imported into a FalkorDB graph, AI extracts decisions with verified quotes, and graph tools power the agent, the web app, MCP and approved actions](docs/architecture-light.svg)

**Contents:** [Capabilities](#core-capabilities) · [Evaluation](#evaluation-benchmarks) · [Quick Start](#quick-start-no-keys-needed) · [Architecture](#architecture--pipelines) · [Data Model](#graph-data-model) · [MCP & OKF](#mcp-server--okf-export) · [Deployment](#deployment) · [Development](#development)

---

## Core Capabilities

| Question | What Fencekeep Delivers |
|---|---|
| **Why is it like this?** | Extracts decisions, supporting reasons, rejected alternatives, and deciders — each tied to a verbatim quote and merged across Slack, RFCs, ADRs, and tickets. |
| **Is that still true?** | Detects **decision drift** when later incidents or benchmarks contradict original reasons. Requires two distinct LLMs to agree plus quote verification. |
| **Who knows this?** | Computes recency-weighted system expertise from commits, reviews, merges, discussions, and decisions (180-day half-life), while flagging departed owners. |
| **What breaks?** | Traverses transitive service dependencies (`DEPENDS_ON*`), owning teams, colliding open work, and active constraining decisions. |
| **Where are we fragile?** | Measures bus factor, departed experts, bridge engineers (`betweenness` centrality), and working communities (`labelPropagation`). |
| **Multi-hop questions** | Executes chained graph walks (e.g., *departed engineers → decisions → affected systems → downstream dependents*) with a numbered step-by-step UI trace. |

### Four Built-In Engineering Workflows

- **Change Impact** — Computes blast radius, downstream owners to notify, constraining decisions, and drafts a heads-up issue.
- **Incident Memory** — Matches alerts to past incidents/fixes and flags stale runbooks (author departed, older than latest postmortem, or backed by drifted decisions).
- **Decision Guard** — Deterministic PR/ticket check (zero AI, zero `@mentions`) that maps touched paths to systems and warns if reversal language conflicts with active decisions.
- **Handoff Plan** — Summarizes single-owner knowledge, open work, and decisions for a departing engineer, proposing successors and a ready-to-review handoff doc.

> [!NOTE]
> **Human-in-the-Loop Writes:** Proposed GitHub comments, handoff docs, and OKF wiki PRs stay `pending` as `(:Action)` nodes until approved in the UI or CLI. Execution is restricted to `FENCEKEEP_ACTION_REPOS`, `@mentions` are defanged, and cross-repo URLs route via `redirect.github.com`.

### Included Workspaces

Each workspace runs in its own isolated FalkorDB graph (multi-graph tenancy):

| Workspace | Graph Key | Dataset | Purpose |
|---|---|---|---|
| **FalkorDB** | `fencekeep` | 13 public FalkorDB GitHub repos (PRs, issues, reviews, discussions, `CODEOWNERS`, manifests, docs) | Proves accuracy on real, unstructured open-source history. |
| **Orbiton** | `fencekeep_orbiton` | Fictional 24-person company ([`workspaces/orbiton`](workspaces/orbiton)) with Slack, Jira CSV, ADRs, postmortems, runbooks, org chart | Demonstrates cross-tool corporate memory, including a key departed engineer. |

---

## Evaluation Benchmarks

> [!IMPORTANT]
> **Why Graph Memory Outperforms Vector RAG:** On 40 ground-truth engineering questions ([`eval/questions.jsonl`](eval/questions.jsonl)), **Fencekeep scores 34/40 (85%) strict vs. 22/40 (55%) for dense vector RAG and 9/40 (22.5%) for keyword RAG.** Even with **zero AI** (`router` mode), deterministic graph traversal scores **32/40 (80%)** — and **36/40 (90%)** after adding multi-hop chains.

All four systems were evaluated using **NVIDIA Nemotron 3.5 Super** (where an LLM is used), scored automatically (**Strict**: exact source cited, ≥ 50% key facts, right people, false premises declined) and graded independently by **GPT-OSS-120B** (**Judged**). Dense RAG embeds 1,500-character chunks with NVIDIA `nemotron-3-embed-1b` in FalkorDB's vector index.

| System | **Strict Score** | **Judged Score** | `why` (17) | `who` (5) | `impact` (3) | `history` (2) | `risk` (3) | `multi-hop` (4) | `false premise` (4) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`fencekeep`** *(Graph Agent)* | **34 / 40 (85%)** | **31 / 40 (77.5%)** | **14/17** | **5/5** | **3/3** | **2/2** | **3/3** | 1/4 | **4/4** |
| **`router`** *(Graph Only, No AI)* | **32 / 40 (80%)** | 26 / 40 (65%) | 14/17 | **5/5** | **3/3** | **2/2** | **3/3** | 0/4\* | **4/4** |
| **`vector`** *(Dense RAG)* | 22 / 40 (55%) | 19 / 40 (47.5%) | 14/17 | 0/5 | 0/3 | 0/2 | 1/3 | 1/4 | **4/4** |
| **`rag`** *(Keyword RAG)* | 9 / 40 (22.5%) | 5 / 40 (12.5%) | 3/17 | 1/5 | 0/3 | 0/2 | 0/3 | 1/4 | **4/4** |

*\*Post-evaluation update: adding chained multi-hop tools raised deterministic `router` scoring to **36/40 strict (4/4 multi-hop)**; only `router` was re-measured after that addition, so the baseline comparison table above reflects the full 4-system run.*

- **Why the gap exists:** Vector RAG matches Fencekeep on `why` questions (where rationale lives in one paragraph) but collapses to **0/5 on `who`**, **0/3 on `impact`**, and **0/2 on `history`** because those answers aggregate relationships across nodes rather than sitting in a single text chunk.
- **Reproduce locally:** `cd backend && uv run fencekeep eval` (or `--rejudge`; full per-question breakdown in [`eval/results.md`](eval/results.md)).

---

## Quick Start (No Keys Needed)

Run the full stack locally using the prebuilt snapshot (`demo/fencekeep-snapshot.tar.gz`) with no GitHub token or LLM keys required:

```bash
docker compose up -d --build              # FalkorDB :6379 (+ Browser :3000), API :8000, Web :8080
docker compose run --rm api fencekeep demo    # Restores both workspace graphs (~30s)
```

Open **http://localhost:8080** for the web UI, or **http://localhost:3000** for FalkorDB Browser. Without LLM keys, chat runs in deterministic **graph-only mode**; add a free [Groq](https://console.groq.com/keys) key to `.env` for full synthesis (use `fencekeep demo --rebuild` to replay ingestion from raw data and `data/llm-cache`).

### Ingest Your Own Data

```bash
cp .env.example .env                                   # Configure LLM keys & GITHUB_TOKEN
docker compose run --rm api fencekeep fetch            # GitHub -> data/raw (FENCEKEEP_REPOS)
docker compose run --rm api fencekeep load             # Structural graph + expertise (no AI)
docker compose run --rm api fencekeep extract          # Extract decisions + verified quotes
docker compose run --rm api fencekeep drift            # Challenge premises against later sources

docker compose run --rm api fencekeep workspace import workspaces/acme
```

<details>
<summary>Supported company workspace folder layout (Slack, Jira/Linear, Docs, Org Chart)</summary>

```text
acme/
  workspace.toml        # name, description
  people.csv            # handle, name, email, team, role, manager, slack_id, jira_name, github, joined, left
  teams.csv             # key, name, description
  systems.csv           # key, name, kind, team, depends_on, aliases, description
  tickets.csv           # Jira / Linear CSV export
  slack/                # Slack workspace export (users.json, channels.json, channel/day.json)
  docs/                 # markdown: adr/, rfc/, postmortems/ (`challenges:` frontmatter), runbooks/, meetings/
```

People are unified across GitHub, Slack, Jira, and email; ADRs/RFCs and `challenges:` postmortem links are parsed deterministically without AI.

</details>

---

## Architecture & Pipelines

**Structure first, AI second.** Structural edges (authorship, code reviews, file touches, replies, dependencies) are parsed directly from source exports so the graph skeleton cannot be hallucinated. AI handles judgment only, wrapped in Python verification.

```mermaid
flowchart TB
    GH["GitHub<br/>PRs, issues, reviews,<br/>manifests, CODEOWNERS"]
    SL["Slack Export"]
    JR["Jira / Linear CSV"]
    DC["Docs<br/>ADRs, RFCs,<br/>postmortems, runbooks"]
    OC["Org Chart CSV"]
    IMP["Deterministic Importers (No AI)<br/>cross-tool identity, system links, replies"]
    FDB[("FalkorDB<br/>isolated graph per workspace")]
    DER["Derive Signals<br/>expertise, collaboration"]
    EXT["AI Extraction<br/>decisions & reasons,<br/>quotes verified verbatim"]
    DRF["Drift Detection<br/>2-model consensus,<br/>quote verified"]
    TOOLS["Graph Tools<br/>Cypher + graph algorithms"]
    AGENT["Agent Loop<br/>retrieval-first, cited"]
    MCP["MCP Server<br/>Claude, Cursor, IDEs"]
    WEB["Web App"]
    ACT["Human Actions<br/>approval-gated writes"]

    GH & SL & JR & DC & OC --> IMP --> FDB
    FDB <--> DER & EXT & DRF
    FDB --> TOOLS --> AGENT & MCP
    AGENT --> WEB & ACT

    classDef source fill:#dbeafe,stroke:#3b6fb6,color:#1b2a40
    classDef ingest fill:#e3f5df,stroke:#3f7f35,color:#1b2a1b
    classDef db fill:#fff1e0,stroke:#b8742a,color:#3a2410
    classDef ai fill:#fde2ec,stroke:#b6476b,color:#3a1422
    classDef use fill:#ede9fe,stroke:#6d5bd0,color:#221a40
    class GH,SL,JR,DC,OC source
    class IMP,DER ingest
    class FDB db
    class EXT,DRF ai
    class TOOLS,AGENT,MCP,WEB,ACT use
```

### Retrieval-First Question Answering

Questions are classified deterministically and backed by graph evidence *before* calling the LLM. Claims citing unknown sources are stripped, false premises are declined, and every answer logs an `(:Answer)-[:USED]->(...)` audit trail.

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web UI
    participant A as FastAPI
    participant R as Router
    participant T as Graph Tools
    participant G as FalkorDB
    participant L as LLM Chain
    U->>W: Why did we move the events pipeline to MSK?
    W->>A: POST /api/ask (SSE stream)
    A->>R: Classify intent & match systems/people
    R->>T: Execute tool (e.g. why)
    T->>G: Full-text lookup + BECAUSE / EVIDENCED_BY traversal
    G-->>T: Decisions, premises, verbatim quotes, sources
    T-->>A: Structured evidence with citation refs [n]
    A->>L: Prompt + retrieved evidence (max 5 tool rounds)
    L-->>A: Draft answer with [n] citations
    A->>A: Strip invalid/hallucinated citations
    A->>G: Persist (:Answer)-[:USED]->(nodes)
    A-->>W: Stream answer, cited sources & reasoning subgraph
    Note over A,L: No LLM available? Router evidence renders directly (graph-only mode).
```

### Extraction & Verbatim Grounding

[`extract/grounding.py`](backend/src/fencekeep/extract/grounding.py) verifies every extracted quote against the raw source (`>= 12` chars, NFKC/markdown-normalized substring or `>= 90%` contiguous match) and drops unverified claims. Restated decisions merge via `DISCUSSED_IN`, while numeric changes (e.g., TTL updates) stay distinct.

```mermaid
flowchart TD
    C["Candidate Thread<br/>PR, issue, Slack, ticket, doc"] --> RANK["Rank by rationale signals<br/>& discussion size"]
    RANK --> TRI{"Triage model:<br/>contains decision?"}
    TRI -->|no| SKIP["Skip"]
    TRI -->|yes| EX["Extract decisions, reasons,<br/>& rejected alternatives with quotes"]
    EX --> VQ{"Quote verified verbatim<br/>in source text?"}
    VQ -->|no| DROP["Drop claim"]
    VQ -->|yes| HAS{"At least 1 verified reason<br/>or rejected option?"}
    HAS -->|no| DROPD["Discard decision"]
    HAS -->|yes| M{"Matches existing decision?<br/>same system, close date, no numeric conflict"}
    M -->|yes| MERGE["Link via DISCUSSED_IN,<br/>append new reasons only"]
    M -->|no| NEW["Create Decision, Premise,<br/>& EVIDENCED_BY edges"]
```

### Conservative Drift Detection

Drift detection runs only against strictly later non-doc sources, ignores implementation restatements, requires two distinct models to agree, and verifies the contradicting quote before writing `CHALLENGES`.

```mermaid
flowchart LR
    P["Active Decision Premise"] --> F["Full-text search for<br/>later related sources"]
    F --> G{"Sufficient topic<br/>overlap?"}
    G -->|no| X1["Filtered"]
    G -->|yes| D{"Decide model:<br/>contradicts premise?"}
    D -->|no| X2["Unrelated"]
    D -->|yes| C{"Distinct second model<br/>confirms with quote?"}
    C -->|no| X3["Rejected"]
    C -->|yes| Q{"Quote verified verbatim<br/>in later source?"}
    Q -->|no| X4["Unverified"]
    Q -->|yes| W["Write CHALLENGES edge;<br/>mark decision.drift = true"]
```

---

## Graph Data Model

```mermaid
erDiagram
    Person }o--o{ Source : "AUTHORED, REVIEWED, MERGED"
    Person }o--o{ System : "KNOWS_ABOUT"
    Person }o--o{ Person : "WORKS_WITH"
    Person }o--o| Team : "MEMBER_OF"
    Team |o--o{ System : "OWNS"
    Person }o--o{ Decision : "DECIDED"
    Decision }o--|| Source : "DECIDED_IN"
    Decision }o--o{ Source : "DISCUSSED_IN"
    Decision ||--|{ Premise : "BECAUSE, REJECTED"
    Premise }o--|{ Source : "EVIDENCED_BY"
    Source }o--o{ Premise : "CHALLENGES"
    Decision }o--o{ System : "AFFECTS"
    Source }o--o{ System : "TOUCHES, MENTIONS"
    System }o--o{ System : "DEPENDS_ON"
    Answer }o--o{ Decision : "USED"

    Person {
        string handle PK
        string name
        string role
        string team
        int left "epoch ms when departed"
    }
    Team {
        string key PK
        string name
    }
    System {
        string key PK
        string kind "repo, code, service"
        string_list aliases
    }
    Source {
        string uid PK
        string kind "pr, issue, thread, ticket, adr, postmortem"
        string title
        string url
        int ts
    }
    Decision {
        string uid PK
        string title
        string status
        bool drift
        float confidence
    }
    Premise {
        string uid PK
        string text
        string option
    }
    Answer {
        string uid PK
        string question
    }
```

Additional structural edges: `REPORTS_TO`, `SUPERSEDES`, `PART_OF`, `IN_REPO`, `ASSIGNED`, `REPLY_TO`, `CLOSES`, and `REFERENCES`. Expertise (`KNOWS_ABOUT.score` in [`derive/expertise.py`](backend/src/fencekeep/derive/expertise.py)) weights actions (`decided=4`, `authored/wrote=3`, `reviewed/worked=1.5`, `merged=1`, `commented/chatted=0.5`) with a **180-day half-life**, while preserving `lifetime` scores for departed risk detection. `WORKS_WITH` is stored bi-directionally so FalkorDB's `betweenness` and `labelPropagation` traverse cleanly.

<details>
<summary>Core Cypher queries powering Fencekeep tools (pasteable in FalkorDB Browser)</summary>

1. **Decision evidence trail (`why`)** — [`agent/tools.py`](backend/src/fencekeep/agent/tools.py)
```cypher
MATCH (d:Decision {uid: $decision})-[rel:BECAUSE|REJECTED]->(p:Premise)-[e:EVIDENCED_BY]->(s:Source)
OPTIONAL MATCH (later:Source)-[c:CHALLENGES]->(p)
RETURN type(rel) AS kind, p.text AS reason, e.quote AS quote, s.title AS source,
       collect(later {.title, .url, quote: c.quote}) AS challenged_by
```

2. **Full-text search across decisions and premises**
```cypher
CALL db.idx.fulltext.queryNodes('Decision', $q) YIELD node, score
RETURN node.uid AS decision, score
UNION
CALL db.idx.fulltext.queryNodes('Premise', $q) YIELD node, score
MATCH (d:Decision)-[:BECAUSE|REJECTED]->(node)
RETURN d.uid AS decision, score
```

3. **System experts (`who_knows`)**
```cypher
MATCH (p:Person)-[k:KNOWS_ABOUT]->(s:System {key: $system})
RETURN p.handle AS person, k.score AS score, k.authored AS authored, k.reviewed AS reviewed,
       k.decided AS decided, k.last_ts AS last_active
ORDER BY k.score DESC LIMIT 5
```

4. **Transitive blast radius (`impact`)**
```cypher
MATCH path = (dependent:System)-[:DEPENDS_ON*1..4]->(:System {key: $repo})
RETURN dependent.key AS dependent, length(path) AS hops, [r IN relationships(path) | r.via] AS via
ORDER BY hops
```

5. **Record verified drift (`fencekeep drift`)** — [`extract/drift.py`](backend/src/fencekeep/extract/drift.py)
```cypher
MATCH (s:Source {uid: $src}), (p:Premise {uid: $premise})
MERGE (s)-[c:CHALLENGES]->(p)
SET c.quote = $quote, c.verdict = $verdict, c.confidence = $confidence
WITH p MATCH (d:Decision)-[:BECAUSE]->(p) SET d.drift = true
```

6. **Bridge engineers (`bus_factor` / betweenness centrality)**
```cypher
CALL algo.betweenness({nodeLabels: ['Person'], relationshipTypes: ['WORKS_WITH']})
YIELD node, score
WITH node, score WHERE score > 0 AND node.left IS NULL
RETURN node.handle AS person, score ORDER BY score DESC LIMIT 5
```

7. **Working communities (`teams` / label propagation)**
```cypher
CALL algo.labelPropagation({nodeLabels: ['Person'], relationshipTypes: ['WORKS_WITH'], maxIterations: 30})
YIELD node, communityId
WITH communityId, collect(node.handle) AS people WHERE size(people) >= 2
RETURN communityId AS team, people ORDER BY size(people) DESC LIMIT 8
```

8. **Shortest path (`connect`)**
```cypher
MATCH (a:Person {handle: $person}), (b:System {key: $system})
RETURN shortestPath((a)-[:AUTHORED|REVIEWED|MERGED|TOUCHES|IN_REPO|PART_OF|DEPENDS_ON|REPLY_TO|DECIDED|DECIDED_IN|AFFECTS*..8]-(b))
```

9. **Departed-owner risk (multi-hop)**
```cypher
MATCH (p:Person)-[:DECIDED]->(d:Decision)-[:AFFECTS]->(s:System)<-[:DEPENDS_ON*1..3]-(dep:System)
WHERE p.left IS NOT NULL
RETURN p.name AS decided_by, d.title AS decision, s.key AS system, collect(DISTINCT dep.key) AS still_depends
```

</details>

---

## MCP Server & OKF Export

Connect Claude Desktop, Cursor, or any MCP client to Fencekeep's **16 read-only graph tools**:

```bash
cd backend && uv run fencekeep mcp                       # stdio
uv run fencekeep mcp --transport streamable-http         # HTTP
```

```json
{
  "mcpServers": {
    "fencekeep": {
      "command": "uv",
      "args": ["--directory", "/path/to/Fencekeep/backend", "run", "fencekeep", "mcp"]
    }
  }
}
```

**Tools:** `search`, `why`, `who_knows`, `impact`, `change_impact`, `incident_memory`, `handoff_plan`, `suggest_owners`, `details`, `person_profile`, `timeline`, `bus_factor`, `drift_report`, `teams`, `connect`, `list_systems` (set `FENCEKEEP_GRAPH_NAME=fencekeep_orbiton` to query Orbiton).

**OKF Export:** `fencekeep okf export` deterministically exports systems, decisions, quotes, drift alerts, people, and a log into an Open Knowledge Format markdown bundle.

---

## Deployment

```mermaid
flowchart LR
    B["Browser"] -->|HTTPS| V["Vercel<br/>Web App"]
    V -->|"/api/* rewrite"| C
    subgraph EC2["AWS EC2 t3.small"]
        C["Caddy :443<br/>auto HTTPS & SSE"] --> API["Fencekeep API<br/>FastAPI"]
        API --> DB[("FalkorDB<br/>internal only")]
    end
    API --> LLM["Free Model Chain<br/>Groq, Cloudflare, NVIDIA,<br/>Gemini, OpenRouter"]
    S3[("S3 Release Bucket")] -.->|"deploy.sh via SSM (no SSH)"| EC2
```

- **Production hardening:** Set `FENCEKEEP_ADMIN_TOKEN` (protects all write/sync endpoints while leaving reads open), configure `FENCEKEEP_CORS_ORIGINS`, and tune `FENCEKEEP_ASK_RATE_LIMIT_PER_MINUTE` (default `20`). See [`deploy/README.md`](deploy/README.md) for EC2/S3/Caddy rollout instructions.

---

## Development

```bash
docker compose up -d falkordb
cd backend && uv sync
uv run fencekeep doctor                  # Verify FalkorDB, GitHub token & LLM keys
uv run fencekeep demo                    # Restore demo graphs
uv run fencekeep ask "Why did we move the events pipeline to MSK?"
uv run fencekeep serve --reload          # API on :8000

cd ../web && npm install && npm run dev   # UI on :5173 (proxies /api -> :8000)
```

**Quality checks:** `uv run pytest`, `uv run ruff check`, `uv run mypy` (`backend/`), and `npm run lint && npm run build` (`web/`). Architectural diagrams live in [`docs/architecture-light.svg`](docs/architecture-light.svg) and [`docs/architecture.png`](docs/architecture.png).

### Free-Tier Model Chains & FalkorDB Notes

- **Multi-provider resilience:** `FENCEKEEP_MODEL_DECIDE`, `FENCEKEEP_MODEL_EXTRACT`, and `FENCEKEEP_MODEL_AGENT` accept comma-separated `provider:model` chains across Groq, Cloudflare Workers AI, NVIDIA Build (no daily cap), Gemini, OpenRouter, OpenAI, Anthropic, and TypeSafe. Daily quota exhaustion triggers automatic cooldown fallback, RPM-capped providers are paced, and `data/llm-cache` caches temp-0 calls.
- **Pinned FalkorDB 6.0.2 safeguards:** `docker-compose.yml` increases `TIMEOUT_DEFAULT` to `30000` ms; optional properties use `coalesce()` ([FalkorDB#3150](https://github.com/FalkorDB/FalkorDB/issues/3150)); portable exports page on non-negative `id(n)` ([FalkorDB#2648](https://github.com/FalkorDB/FalkorDB/issues/2648)); unpaired emoji surrogates are sanitized in Python at load time; and `WORKS_WITH` edges are bidirectional.

### Current Scope

- Live incremental sync targets GitHub; Slack, Jira/Linear, org charts, and internal docs ingest via `fencekeep workspace import`.
- Orbiton is synthetic sample data; the FalkorDB workspace uses real public repositories.
