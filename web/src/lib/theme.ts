import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'fencekeep.theme'

function readSaved(): Theme | null {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage unavailable */
  }
  return null
}

function initial(): Theme {
  return readSaved() ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(initial)
  const [manual, setManual] = useState<boolean>(() => readSaved() !== null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    if (!manual) return
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* storage unavailable */
    }
  }, [theme, manual])

  useEffect(() => {
    if (manual || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [manual])

  const toggle = () => {
    setManual(true)
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }

  return [theme, toggle]
}

/** Read a CSS custom property (canvas drawing can't use CSS classes). */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
