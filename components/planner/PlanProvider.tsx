'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { PlanV2 } from '@/lib/plan/types'
import { setLocked } from '@/lib/plan/edit'
import { fetchLockedDays } from '@/lib/plan/holidays'
import { clearCurrent, loadCurrent, saveCurrent } from '@/lib/plan/storage'
import { loadShareFromHash } from '@/lib/plan/share'

/**
 * - `local`: the person's own plan, saved in this browser on every change.
 * - `shared`: opened from a share link. Read-only unless the link had an edit key;
 *   editing turns it into the person's own local copy.
 * - `demo`: the example plan. Editable to try things out, never saved.
 */
export type PlanMode = 'local' | 'shared' | 'demo'

interface PlanContextValue {
  plan: PlanV2 | null
  status: 'loading' | 'ready'
  mode: PlanMode
  readOnly: boolean
  /** Apply an edit. Ignored while read-only. */
  update: (fn: (plan: PlanV2) => PlanV2) => void
  /** Replace the whole plan (new plan, opened a save…). Makes it the local plan. */
  replace: (plan: PlanV2 | null) => void
  /** Turn a read-only shared plan into the person's own editable copy. */
  keepCopy: () => void
}

const PlanContext = createContext<PlanContextValue | null>(null)

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext)
  if (!ctx) throw new Error('usePlan must be used inside <PlanProvider>')
  return ctx
}

/** For components that can live outside a planner (e.g. shared headers). */
export function useOptionalPlan(): PlanContextValue | null {
  return useContext(PlanContext)
}

function clearAddressBar() {
  if (typeof window !== 'undefined' && (window.location.hash || window.location.search)) {
    history.replaceState(null, '', window.location.pathname)
  }
}

interface Props {
  children: ReactNode
  /** Supply a plan to run in demo mode instead of loading from the browser. */
  demoPlan?: PlanV2
}

export function PlanProvider({ children, demoPlan }: Props) {
  const [plan, setPlan] = useState<PlanV2 | null>(demoPlan ?? null)
  const [status, setStatus] = useState<'loading' | 'ready'>(demoPlan ? 'ready' : 'loading')
  const [mode, setMode] = useState<PlanMode>(demoPlan ? 'demo' : 'local')
  const [readOnly, setReadOnly] = useState(false)
  const modeRef = useRef(mode)
  modeRef.current = mode

  // Initial load: a share link wins over the saved plan.
  useEffect(() => {
    if (demoPlan) return
    let cancelled = false
    ;(async () => {
      const { hash, search } = window.location
      if (hash) {
        try {
          const shared = await loadShareFromHash(hash, search)
          if (shared && !cancelled) {
            setPlan(shared.plan)
            setMode('shared')
            setReadOnly(shared.readOnly)
            setStatus('ready')
            return
          }
        } catch { /* fall back to the saved plan */ }
      }
      if (cancelled) return
      setPlan(loadCurrent())
      setStatus('ready')
    })()
    return () => { cancelled = true }
  }, [demoPlan])

  // Save local plans on every change.
  useEffect(() => {
    if (mode === 'local' && plan) saveCurrent(plan)
  }, [plan, mode])

  // Bank holidays: fetched whenever the region or dates change (they reset `locked`).
  const lockedFor = plan ? `${plan.region}|${plan.startDate}|${plan.endDate}` : ''
  const needsHolidays = !!plan && Object.keys(plan.locked).length === 0
  useEffect(() => {
    if (!plan || !needsHolidays) return
    let cancelled = false
    fetchLockedDays(plan).then(locked => {
      if (!cancelled && locked && Object.keys(locked).length) setPlan(p => (p ? setLocked(p, locked) : p))
    }).catch(() => {})
    return () => { cancelled = true }
  }, [lockedFor, needsHolidays]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = useCallback((fn: (p: PlanV2) => PlanV2) => {
    if (readOnly) return
    setPlan(p => (p ? fn(p) : p))
    if (modeRef.current === 'shared') {
      // An editable shared link: from the first change on, it's this person's own copy.
      setMode('local')
      clearAddressBar()
    }
  }, [readOnly])

  const replace = useCallback((next: PlanV2 | null) => {
    setPlan(next)
    setReadOnly(false)
    if (modeRef.current !== 'demo') {
      setMode('local')
      clearAddressBar()
      if (!next) clearCurrent()
    }
  }, [])

  const keepCopy = useCallback(() => {
    setPlan(p => (p ? { ...p, editKey: undefined } : p))
    setReadOnly(false)
    setMode('local')
    clearAddressBar()
  }, [])

  const value = useMemo(() => ({ plan, status, mode, readOnly, update, replace, keepCopy }), [plan, status, mode, readOnly, update, replace, keepCopy])
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}
