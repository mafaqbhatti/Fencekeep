import { Boxes, GitCompareArrows, Inbox, Landmark, Menu, MessageSquareText, Moon, Settings, ShieldCheck, Siren, Sun, UserRoundMinus, Users, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { href, type Route } from '../lib/router'
import type { Theme } from '../lib/theme'
import type { Health, WorkspaceInfo } from '../lib/types'
import { cx } from './ui'

interface Props {
  route: Route
  theme: Theme
  onToggleTheme: () => void
  health: Health | null
  healthError: boolean
  workspaces: WorkspaceInfo[]
  workspace: string | null
  onWorkspace: (graph: string) => void
  pending: number
  children: ReactNode
}

const NAV: { page: string; label: string; icon: typeof Users; group?: string }[] = [
  { page: 'ask', label: 'Ask', icon: MessageSquareText },
  { page: 'decisions', label: 'Decisions', icon: Landmark },
  { page: 'people', label: 'People', icon: Users },
  { page: 'systems', label: 'Systems', icon: Boxes },
  { page: 'guard', label: 'Decision guard', icon: ShieldCheck, group: 'Workflows' },
  { page: 'change', label: 'Change impact', icon: GitCompareArrows, group: 'Workflows' },
  { page: 'incident', label: 'Incident memory', icon: Siren, group: 'Workflows' },
  { page: 'handoff', label: 'Handoff', icon: UserRoundMinus, group: 'Workflows' },
  { page: 'approvals', label: 'Approvals', icon: Inbox, group: 'Workspace' },
  { page: 'settings', label: 'Settings', icon: Settings, group: 'Workspace' },
]

export function Shell({ route, theme, onToggleTheme, health, healthError, workspaces, workspace, onWorkspace, pending, children }: Props) {
  const [open, setOpen] = useState(false)
  const agentReady = health?.llm.agent?.ready
  const current = route.page === 'source' ? '' : route.page

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-3.5 text-rail-fg" aria-label="Main">
      <a href={href('ask')} className="mb-4 flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-rail-surface/60" onClick={() => setOpen(false)}>
        <img src="/fencekeep.svg?v=2" alt="" className="h-8 w-8 rounded-lg ring-1 ring-rail-line" />
        <div className="min-w-0">
          <span className="block text-[15px] font-semibold leading-tight tracking-tight text-rail-fg">Fencekeep</span>
          <span className="block text-[10.5px] font-medium tracking-wide text-accent">Company Brain</span>
        </div>
      </a>

      <label htmlFor="workspace-select" className="mb-3 block px-1">
        <span className="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-widest text-rail-muted">Workspace</span>
        <select
          id="workspace-select"
          name="workspace"
          value={workspace ?? ''}
          onChange={(e) => onWorkspace(e.target.value)}
          className="h-9 w-full rounded-lg border border-rail-line bg-rail-surface px-2.5 text-sm font-medium text-rail-fg transition focus:border-accent focus:outline-none"
          aria-label="Workspace"
        >
          {workspaces.map((w) => (
            <option key={w.graph} value={w.graph} className="bg-rail text-rail-fg">
              {w.name}
            </option>
          ))}
        </select>
      </label>

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto scroll-thin pr-0.5">
        {NAV.map((item, i) => {
          const Icon = item.icon
          const showGroup = item.group && item.group !== NAV[i - 1]?.group
          const active = current === item.page
          return (
            <div key={item.page}>
              {showGroup && (
                <p className="mb-1.5 mt-4 border-t border-rail-line/70 px-3 pt-3 text-[10px] font-semibold uppercase tracking-widest text-rail-muted">
                  {item.group}
                </p>
              )}
              <a
                href={href(item.page)}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition',
                  active
                    ? 'border-l-2 border-accent bg-rail-surface font-semibold text-rail-fg'
                    : 'text-rail-muted hover:bg-rail-surface/60 hover:text-rail-fg',
                )}
              >
                <Icon className={cx('h-4 w-4 shrink-0', active ? 'text-accent' : 'text-rail-muted')} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.page === 'approvals' && pending > 0 && (
                  <span className="rounded-full bg-copper px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{pending}</span>
                )}
              </a>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-rail-line px-2 pt-3">
        <span
          className={cx(
            'h-2 w-2 shrink-0 rounded-full',
            healthError ? 'bg-copper' : agentReady ? 'bg-accent' : 'bg-rail-muted',
          )}
        />
        <span
          className="min-w-0 flex-1 truncate text-xs text-rail-muted"
          title={healthError ? 'API unreachable' : agentReady ? 'AI answers, grounded in the graph' : 'No AI key: answers come straight from the graph'}
        >
          {healthError ? 'Reconnecting…' : agentReady ? 'AI answers on' : 'Graph-only answers'}
        </span>
        <button
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1 rounded-md border border-rail-line bg-rail-surface px-2 py-1 text-xs font-medium text-rail-fg transition hover:border-accent"
          aria-label="Toggle theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-accent" /> : <Moon className="h-3.5 w-3.5 text-accent" />}
        </button>
      </div>
    </nav>
  )

  return (
    <div className="flex h-dvh bg-bg text-fg">
      <aside className="hidden w-64 shrink-0 border-r border-rail-line bg-rail lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-black/50 backdrop-blur-[1px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-rail-line bg-rail shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-rail-line bg-rail px-4 py-2.5 text-rail-fg lg:hidden">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setOpen((o) => !o)} className="rounded-md p-1.5 text-rail-muted hover:bg-rail-surface hover:text-rail-fg" aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <img src="/fencekeep.svg?v=2" alt="" className="h-6 w-6 rounded-md ring-1 ring-rail-line" />
            <span className="font-semibold tracking-tight">Fencekeep</span>
          </div>
          <button
            onClick={onToggleTheme}
            className="rounded-md border border-rail-line bg-rail-surface p-1.5 text-accent"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto scroll-thin">{children}</main>
      </div>
    </div>
  )
}
