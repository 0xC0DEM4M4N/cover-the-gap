'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import type { Theme } from '@/lib/types'

export type ThemePreference = Theme | 'system'

interface ThemeContextType {
  /** The theme actually showing. */
  theme: Theme
  /** What the person chose; 'system' follows the device. */
  preference: ThemePreference
  setPreference: (p: ThemePreference) => void
  toggleTheme: () => void
}

const STORAGE_KEY = 'campCalendarTheme'

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  preference: 'system',
  setPreference: () => {},
  toggleTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

function systemTheme(): Theme {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  } catch { /* ignore */ }
  return 'system'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>('system')
  const [theme, setTheme] = useState<Theme>('light')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setPref(readPreference())
    setMounted(true)
  }, [])

  // Resolve the preference and keep following the device while on 'system'.
  useEffect(() => {
    if (!mounted) return
    const apply = () => {
      const next = preference === 'system' ? systemTheme() : preference
      setTheme(next)
      document.documentElement.setAttribute('data-theme', next)
    }
    apply()
    if (preference !== 'system') return
    let mql: MediaQueryList | null = null
    try { mql = window.matchMedia('(prefers-color-scheme: dark)') } catch { /* ignore */ }
    mql?.addEventListener?.('change', apply)
    return () => mql?.removeEventListener?.('change', apply)
  }, [preference, mounted])

  const setPreference = useCallback((p: ThemePreference) => {
    setPref(p)
    try { localStorage.setItem(STORAGE_KEY, p) } catch { /* ignore */ }
  }, [])

  const toggleTheme = useCallback(() => {
    setPreference(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setPreference])

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
