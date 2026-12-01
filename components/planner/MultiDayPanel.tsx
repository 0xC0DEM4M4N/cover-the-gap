'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { PlanV2 } from '@/lib/plan/types'
import { formatTime, parseTime } from '@/lib/plan/time'
import { addActivity, clearDays, paintBookings } from '@/lib/plan/edit'
import { fmtDate } from '@/lib/plan/format'
import { personColor } from '@/lib/plan/people'
import { usePlan } from './PlanProvider'
import type { Selection } from './usePlannerView'
import { personName } from './MonthView'
import { Button, Field, Icon, PersonDot, inputClass } from './ui'

const NEW = '__new__'

interface Props {
  plan: PlanV2
  /** The selected child-days. */
  cells: Selection[]
  locale: string
  /** True when picking by tap rather than shift/ctrl-click. */
  touchMode: boolean
  onClose: () => void
}

/** Book or clear the same thing on several days at once. */
export default function MultiDayPanel({ plan, cells, locale, touchMode, onClose }: Props) {
  const t = useTranslations('planner')
  const { update, readOnly } = usePlan()
  const [activityId, setActivityId] = useState(plan.activities.find(a => a.kind === 'care')?.id || plan.activities[0]?.id || NEW)
  const [newName, setNewName] = useState('')
  const [start, setStart] = useState(formatTime(plan.day.start))
  const [end, setEnd] = useState(formatTime(plan.day.end))
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const count = new Set(cells.map(c => c.date)).size
  // Children in plan order, each with their selected days.
  const byPerson = plan.people
    .map(p => ({ id: p.id, dates: cells.filter(c => c.personId === p.id).map(c => c.date).sort() }))
    .filter(g => g.dates.length)
  // Per date, which children: booked together so a shared day stays one booking.
  const byDate = new Map<string, string[]>()
  for (const c of cells) byDate.set(c.date, [...(byDate.get(c.date) || []), c.personId])

  const book = () => {
    const s = parseTime(start), e = parseTime(end)
    if (s == null || e == null || e <= s) { setError(t('errorTimes')); return }
    if (!count) return
    if (activityId === NEW && !newName.trim()) { setError(t('errorActivityName')); return }
    setError(null)
    update(p => {
      let next = p
      let id = activityId
      if (id === NEW) {
        const added = addActivity(next, { name: newName })
        next = added.plan
        id = added.id
      }
      for (const [date, personIds] of byDate) next = paintBookings(next, [date], { personIds, activityId: id, start: s, end: e })
      return next
    })
    setStatus(t('bookedDays'))
  }

  const clear = () => {
    if (!count) return
    const names = byPerson.map(g => personName(plan, g.id, t)).join(', ')
    if (!window.confirm(t('clearDaysConfirm', { names }))) return
    update(p => {
      let next = p
      for (const [date, personIds] of byDate) next = clearDays(next, [date], personIds)
      return next
    })
    setStatus(t('clearedDays'))
  }

  return (
    <section className="pl-card p-5" aria-labelledby="multi-panel-title">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="multi-panel-title" className="m-0 font-display text-xl font-bold">{t('multiTitle', { count })}</h2>
          <ul aria-label={t('selectedDaysLabel')} className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
            {byPerson.map(g => (
              <li key={g.id}>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold"><PersonDot color={personColor(plan, g.id)} />{personName(plan, g.id, t)} · {g.dates.length}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {g.dates.map(d => <span key={d} className="rounded-md bg-pl-subtle px-2 py-1 text-xs font-semibold">{fmtDate(d, locale, { weekday: 'short', day: 'numeric', month: 'short' })}</span>)}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={onClose} aria-label={t('stopSelecting')} className="-mr-2 flex h-10 w-10 flex-none items-center justify-center rounded-lg hover:bg-pl-subtle"><Icon name="close" /></button>
      </div>
      <p className="mb-0 mt-3 text-[13px] text-pl-muted">{touchMode ? t('multiTouchHint') : t('multiHint')}</p>

      {!readOnly && (
        <form className="mt-4 flex flex-col gap-3.5 rounded-xl bg-pl-subtle p-4" onSubmit={e => { e.preventDefault(); book() }}>
          <Field label={t('activity')}>{id => (
            <select id={id} className={inputClass} value={activityId} onChange={e => setActivityId(e.target.value)}>
              {plan.activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              <option value={NEW}>{t('newActivityOption')}</option>
            </select>
          )}</Field>
          {activityId === NEW && (
            <Field label={t('newActivityName')}>{id => <input id={id} className={inputClass} value={newName} onChange={e => setNewName(e.target.value)} />}</Field>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <Field label={t('from')}>{id => <input id={id} type="time" step={900} className={inputClass} value={start} onChange={e => setStart(e.target.value)} />}</Field>
            <Field label={t('until')}>{id => <input id={id} type="time" step={900} className={inputClass} value={end} onChange={e => setEnd(e.target.value)} />}</Field>
          </div>
          {error && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" type="submit">{t('bookDays')}</Button>
            <Button variant="danger" onClick={clear}>{t('clearDays')}</Button>
          </div>
          <p className="m-0 text-xs text-pl-muted">{t('paintHint')}</p>
        </form>
      )}
      <p role="status" className="mb-0 mt-3 min-h-5 text-sm font-semibold text-pl-ok">{status}</p>
      <Button className="mt-1 w-full" onClick={onClose}>{t('stopSelecting')}</Button>
    </section>
  )
}
