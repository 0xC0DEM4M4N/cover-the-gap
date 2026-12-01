'use client'

import { useTheme } from '@/components/ThemeProvider'

/** One button that flips light and dark. "Match my device" lives in Settings. */
export default function ThemeSwitch({ toDark, toLight }: { toDark: string; toLight: string }) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? toLight : toDark}
      title={dark ? toLight : toDark}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[var(--lp-ink)] text-[var(--lp-ink)] hover:bg-[var(--lp-chip)]"
    >
      {dark ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" /></svg>
      )}
    </button>
  )
}
