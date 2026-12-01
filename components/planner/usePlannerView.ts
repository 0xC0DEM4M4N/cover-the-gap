'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PlanV2 } from '@/lib/plan/types'
import { planDates } from '@/lib/plan/coverage'
import { addDays, addMonths, clampDate, monthStart, toISO, weekStart } from '@/lib/plan/format'
import { loadHiddenPeople, saveHiddenPeople } from '@/lib/plan/storage'

export type ViewMode = 'week' | 'month' | 'list'

export interface Selection {
  date: string
  personId: string
}

/** Modifier keys from the click that made a selection. */
export interface SelectMods {
  shiftKey?: boolean
  metaKey?: boolean
  ctrlKey?: boolean
}

export const cellKey = (date: string, personId: string) => `${date}|${personId}`

function todayISO() {
  return toISO(new Date())
}

/** Where the board opens: today if it's inside the plan, otherwise the first day. */
function initialAnchor(plan: PlanV2): string {
  return clampDate(todayISO(), plan.startDate, plan.endDate)
}

export function usePlannerView(plan: PlanV2, storageKey: string) {
  const [view, setView] = useState<ViewMode>('week')
  const [anchor, setAnchor] = useState(() => initialAnchor(plan))
  const [selection, setSelection] = useState<Selection | null>(null)
  // Several child-days picked with shift/ctrl-click (or "select several days" on touch), as "date|personId".
  const [cells, setCells] = useState<string[]>([])
  const [multiMode, setMultiMode] = useState(false)
  // True when the anchor was a whole day (month view), so a shift-click range covers every child shown.
  const [anchorWhole, setAnchorWhole] = useState(false)
  const [hidden, setHidden] = useState<string[]>(() => loadHiddenPeople(storageKey))

  // Keep the anchor inside the plan when its dates change.
  useEffect(() => {
    setAnchor(a => clampDate(a, plan.startDate, plan.endDate))
  }, [plan.startDate, plan.endDate])

  const visiblePeople = useMemo(() => {
    const shown = plan.people.filter(p => !hidden.includes(p.id))
    return shown.length ? shown : plan.people.slice(0, 1)
  }, [plan.people, hidden])

  const togglePerson = useCallback((id: string) => {
    setHidden(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      // Never hide everyone.
      if (plan.people.every(p => next.includes(p.id))) return prev
      saveHiddenPeople(storageKey, next)
      return next
    })
  }, [plan.people, storageKey])

  const allDates = useMemo(() => planDates(plan), [plan])

  const weekDates = useMemo(() => {
    const start = weekStart(anchor)
    const days = plan.includeWeekends ? 7 : 5
    return Array.from({ length: days }, (_, i) => addDays(start, i)).filter(d => d >= plan.startDate && d <= plan.endDate)
  }, [anchor, plan.includeWeekends, plan.startDate, plan.endDate])

  const canPrev = view === 'month' ? monthStart(anchor) > monthStart(plan.startDate) : weekStart(anchor) > weekStart(plan.startDate)
  const canNext = view === 'month' ? monthStart(anchor) < monthStart(plan.endDate) : weekStart(anchor) < weekStart(plan.endDate)

  const step = useCallback((dir: -1 | 1) => {
    setAnchor(a => {
      const next = view === 'month' ? addMonths(a, dir) : addDays(weekStart(a), dir * 7)
      return clampDate(next, plan.startDate, plan.endDate)
    })
  }, [view, plan.startDate, plan.endDate])

  const selectable = useCallback((d: string) => !plan.locked[d], [plan.locked])
  const visibleIds = useMemo(() => visiblePeople.map(p => p.id), [visiblePeople])

  /**
   * Select a child's day. With shift, add the block from the last plain click to
   * this one (days × children, like a spreadsheet); with ctrl/cmd, or in
   * "select several" mode, add or remove just this one. `wholeDay` (month view's
   * day button) means every child shown.
   */
  const select = useCallback((sel: Selection | null, mods?: SelectMods, opts?: { wholeDay?: boolean }) => {
    if (!sel) { setSelection(null); setCells([]); setMultiMode(false); return }
    const whole = !!opts?.wholeDay
    const range = !!mods?.shiftKey
    const toggle = !range && (!!mods?.metaKey || !!mods?.ctrlKey || multiMode)
    if ((range || toggle) && selection && selectable(sel.date)) {
      const anchorCells = !selectable(selection.date) ? []
        : anchorWhole ? visibleIds.map(id => cellKey(selection.date, id))
        : [cellKey(selection.date, selection.personId)]
      const current = cells.length ? cells : anchorCells
      if (range) {
        const [a, b] = selection.date <= sel.date ? [selection.date, sel.date] : [sel.date, selection.date]
        const dates = allDates.filter(d => d >= a && d <= b && selectable(d))
        let who: string[]
        if (whole || anchorWhole) who = visibleIds
        else {
          const i = visibleIds.indexOf(selection.personId), j = visibleIds.indexOf(sel.personId)
          who = i < 0 || j < 0 ? [sel.personId] : visibleIds.slice(Math.min(i, j), Math.max(i, j) + 1)
        }
        const added = dates.flatMap(d => who.map(id => cellKey(d, id)))
        setCells(Array.from(new Set([...current, ...added])).sort())
        return
      }
      const target = (whole ? visibleIds : [sel.personId]).map(id => cellKey(sel.date, id))
      const allIn = target.every(k => current.includes(k))
      const next = allIn ? current.filter(k => !target.includes(k)) : Array.from(new Set([...current, ...target])).sort()
      setCells(next)
      return
    }
    setSelection(sel)
    setCells([])
    setAnchorWhole(whole)
    setAnchor(sel.date)
  }, [selection, cells, multiMode, anchorWhole, allDates, selectable, visibleIds])

  /** Start picking several child-days from the current one (for touch, where there is no shift key). */
  const startMulti = useCallback(() => {
    setMultiMode(true)
    if (selection && selectable(selection.date)) setCells([cellKey(selection.date, selection.personId)])
  }, [selection, selectable])

  const endMulti = useCallback(() => { setMultiMode(false); setCells([]) }, [])

  const isMulti = multiMode || cells.length > 1
  const selectedCells: Selection[] = useMemo(() => cells.map(k => {
    const [date, personId] = k.split('|')
    return { date, personId }
  }), [cells])

  /** Whether this child's day is selected (one of several, or the single selection). */
  const isSelected = useCallback((date: string, personId: string) => (
    isMulti ? cells.includes(cellKey(date, personId)) : !!selection && selection.date === date && selection.personId === personId
  ), [isMulti, cells, selection])

  // Drop a selection that no longer exists (person removed, dates changed).
  useEffect(() => {
    if (!selection) return
    if (!plan.people.some(p => p.id === selection.personId) || selection.date < plan.startDate || selection.date > plan.endDate) setSelection(null)
  }, [plan.people, plan.startDate, plan.endDate, selection])

  return { view, setView, anchor, setAnchor, weekDates, allDates, step, canPrev, canNext, selection, select, selectedCells, isSelected, isMulti, multiMode, startMulti, endMulti, visiblePeople, hidden, togglePerson }
}
