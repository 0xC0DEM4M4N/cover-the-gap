'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { Booking, PlanV2 } from '@/lib/plan/types'
import { bookingCosts, dayCoverage, type Segment } from '@/lib/plan/coverage'
import { formatDuration, formatTime, parseTime } from '@/lib/plan/time'
import { addActivity, deleteBooking, paintBookings, updateBooking } from '@/lib/plan/edit'
import { fmtDate, formatMoney } from '@/lib/plan/format'
import { usePlan } from './PlanProvider'
import type { Selection } from './usePlannerView'
import { personName } from './MonthView'
import { Button, Field, Icon, PersonDot, Swatch, inputClass } from './ui'
import { personColor } from '@/lib/plan/people'
import { textOn } from '@/lib/plan/color'
import { leaveUse } from '@/lib/plan/leave'
import { pendingFor } from '@/lib/plan/requests'

interface Props {
  plan: PlanV2
  selection: Selection
  weekDates: string[]
  locale: string
  onClose: () => void
  /** Start picking several days (for touch, where there is no shift key). */
  onSelectSeveral?: () => void
  /** Ask a helper to cover this time. Left out where questions can't be sent. */
  onAsk?: (slot: { date: string; start: number; end: number }) => void
}

interface Draft {
  bookingId?: string
  activityId: string
  newActivityName: string
  start: string
  end: string
  personIds: string[]
  alsoOn: string[]
}

const NEW = '__new__'

export default function DayPanel({ plan, selection, weekDates, locale, onClose, onSelectSeveral, onAsk }: Props) {
  const t = useTranslations('planner')
  const { update, readOnly } = usePlan()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const acts = useMemo(() => new Map(plan.activities.map(a => [a.id, a])), [plan.activities])
  const cov = dayCoverage(plan, selection.date, selection.personId)
  const name = personName(plan, selection.personId, t)
  const dayLabel = fmtDate(selection.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const dayCost = bookingCosts(plan, { personIds: [selection.personId], from: selection.date, to: selection.date })

  const bookingFor = (s: Segment): Booking | undefined => (s.bookingId ? plan.bookings.find(b => b.id === s.bookingId) : undefined)

  const startDraft = (from: number, to: number, booking?: Booking) => {
    setError(null)
    setDraft({
      bookingId: booking?.id,
      activityId: booking?.activityId || plan.activities.find(a => a.kind === 'care')?.id || plan.activities[0]?.id || NEW,
      newActivityName: '',
      start: formatTime(booking?.start ?? from),
      end: formatTime(booking?.end ?? to),
      personIds: booking ? [...booking.personIds] : [selection.personId],
      alsoOn: [],
    })
  }

  const firstGap = cov.segments.find(s => !s.activityId)

  // What this booking would do to anyone's annual leave, worked out by trying it.
  const leaveHints = useMemo(() => {
    if (!draft || draft.activityId === NEW) return []
    const act = plan.activities.find(a => a.id === draft.activityId)
    const start = parseTime(draft.start), end = parseTime(draft.end)
    if (!act?.leaveFor?.length || start == null || end == null || end <= start || !draft.personIds.length) return []
    const without = draft.bookingId ? deleteBooking(plan, draft.bookingId) : plan
    const next = paintBookings(without, [selection.date, ...draft.alsoOn], { personIds: draft.personIds, activityId: act.id, start, end })
    return leaveUse(next).filter(u => act.leaveFor!.includes(u.adult.id))
  }, [draft, plan, selection.date])

  const save = () => {
    if (!draft) return
    const start = parseTime(draft.start), end = parseTime(draft.end)
    if (start == null || end == null || end <= start) { setError(t('errorTimes')); return }
    if (!draft.personIds.length) { setError(t('errorWho')); return }
    if (draft.activityId === NEW && !draft.newActivityName.trim()) { setError(t('errorActivityName')); return }
    update(p => {
      let next = p
      let activityId = draft.activityId
      if (activityId === NEW) {
        const added = addActivity(next, { name: draft.newActivityName })
        next = added.plan
        activityId = added.id
      }
      if (draft.bookingId) {
        next = updateBooking(next, draft.bookingId, { activityId, start, end, personIds: draft.personIds })
        if (draft.alsoOn.length) next = paintBookings(next, draft.alsoOn, { personIds: draft.personIds, activityId, start, end })
        return next
      }
      return paintBookings(next, [selection.date, ...draft.alsoOn], { personIds: draft.personIds, activityId, start, end })
    })
    setDraft(null)
  }

  const remove = (id: string) => update(p => deleteBooking(p, id))

  return (
    <section className="pl-card p-5" aria-labelledby="day-panel-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-pl-muted">{t('selected')}</div>
          <h2 id="day-panel-title" className="m-0 mt-0.5 font-display text-xl font-bold">
            <span className="mr-1.5 inline-block -translate-y-px align-middle"><PersonDot color={personColor(plan, selection.personId)} size={12} /></span>{name} · {dayLabel}
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t('closePanel')} className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-pl-subtle"><Icon name="close" /></button>
      </div>

      {cov.locked ? (
        <p className="mb-0 mt-4 text-sm text-pl-muted">{plan.locked[selection.date]?.label || t('bankHoliday')} · {t('noCoverNeeded')}</p>
      ) : (
        <>
          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {cov.segments.map((s, i) => {
              const a = s.activityId ? acts.get(s.activityId) : null
              const b = bookingFor(s)
              const asked = !a && !readOnly ? pendingFor(plan, selection.date, s.start, s.end, selection.personId) : undefined
              const shared = b && b.personIds.length > 1 ? b.personIds.filter(id => id !== selection.personId).map(id => personName(plan, id, t)).join(', ') : ''
              return (
                <li key={i} className={`flex flex-wrap items-center gap-2.5 rounded-xl px-3 py-2.5 ${a ? 'bg-pl-subtle' : 'bg-pl-gapbg'}`}>
                  <Swatch color={a?.color} gap={!a} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-semibold ${a ? '' : 'text-pl-gap'}`}>{a ? a.name : t('uncovered')}</span>
                    <span className="text-[13px] text-pl-muted">{formatTime(s.start)}–{formatTime(s.end)} · {formatDuration(s.end - s.start)}{shared ? ` · ${t('withPeople', { names: shared })}` : ''}</span>
                    {asked && <span className="block text-[13px] font-semibold text-pl-ink2">{t('ask.waitingFor', { name: asked.helper })}</span>}
                  </span>
                  {!readOnly && (a && b ? (
                    <span className="flex gap-1">
                      <button type="button" onClick={() => startDraft(s.start, s.end, b)} aria-label={t('editBooking', { activity: a.name })} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-pl-surface"><Icon name="edit" size={18} /></button>
                      <button type="button" onClick={() => remove(b.id)} aria-label={t('removeBooking', { activity: a.name })} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-pl-surface"><Icon name="trash" size={18} /></button>
                    </span>
                  ) : !a && (
                    <span className="flex gap-1.5">
                      {onAsk && !asked && <Button size="sm" onClick={() => onAsk({ date: selection.date, start: s.start, end: s.end })}>{t('ask.short')}</Button>}
                      <Button variant="gap" size="sm" onClick={() => startDraft(s.start, s.end)}>{t('fillGap')}</Button>
                    </span>
                  ))}
                </li>
              )
            })}
          </ul>
          {dayCost.total > 0 && <p className="mb-0 mt-3 text-sm text-pl-muted">{t('dayCost', { cost: formatMoney(dayCost.total, plan, locale) })}</p>}

          {!readOnly && !draft && (
            <Button variant="ghost" className="mt-3 w-full border border-dashed border-pl-field" onClick={() => startDraft(firstGap?.start ?? cov.window.start, firstGap?.end ?? cov.window.end)}>
              <Icon name="plus" size={18} /> {t('addActivity')}
            </Button>
          )}
          {!readOnly && !draft && onSelectSeveral && (
            <Button variant="ghost" size="sm" className="mt-2 w-full text-pl-ink2" onClick={onSelectSeveral}>{t('selectSeveral')}</Button>
          )}

          {draft && (
            <form className="mt-4 flex flex-col gap-3.5 rounded-xl bg-pl-subtle p-4" onSubmit={e => { e.preventDefault(); save() }} aria-label={draft.bookingId ? t('editBookingTitle') : t('addActivity')}>
              <Field label={t('activity')}>{id => (
                <select id={id} className={inputClass} value={draft.activityId} onChange={e => setDraft({ ...draft, activityId: e.target.value })}>
                  {plan.activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  <option value={NEW}>{t('newActivityOption')}</option>
                </select>
              )}</Field>
              {draft.activityId === NEW && (
                <Field label={t('newActivityName')}>{id => (
                  <input id={id} className={inputClass} value={draft.newActivityName} onChange={e => setDraft({ ...draft, newActivityName: e.target.value })} autoFocus />
                )}</Field>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Field label={t('from')}>{id => <input id={id} type="time" step={900} className={inputClass} value={draft.start} onChange={e => setDraft({ ...draft, start: e.target.value })} />}</Field>
                <Field label={t('until')}>{id => <input id={id} type="time" step={900} className={inputClass} value={draft.end} onChange={e => setDraft({ ...draft, end: e.target.value })} />}</Field>
              </div>
              {plan.people.length > 1 && (
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('who')}</legend>
                  <div className="flex flex-wrap gap-2">
                    {plan.people.map(p => {
                      const on = draft.personIds.includes(p.id)
                      return (
                        <label key={p.id} className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pl-focus ${on ? 'border-transparent' : 'border-pl-field bg-pl-surface'}`} style={on ? { background: personColor(plan, p.id), color: textOn(personColor(plan, p.id)) } : undefined}>
                          <input type="checkbox" className="sr-only" checked={on} onChange={() => setDraft({ ...draft, personIds: on ? draft.personIds.filter(x => x !== p.id) : [...draft.personIds, p.id] })} />
                          <span className="flex h-4 w-4 flex-none items-center justify-center">{on ? <Icon name="check" size={16} /> : <PersonDot color={personColor(plan, p.id)} />}</span>{personName(plan, p.id, t)}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              )}
              {weekDates.length > 1 && (
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('alsoOn')}</legend>
                  <div className="flex flex-wrap gap-2">
                    {weekDates.filter(d => d !== selection.date && !plan.locked[d]).map(d => {
                      const on = draft.alsoOn.includes(d)
                      return (
                        <label key={d} className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-semibold focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pl-focus ${on ? 'border-transparent bg-pl-ink text-pl-bg' : 'border-pl-field bg-pl-surface'}`}>
                          <input type="checkbox" className="sr-only" checked={on} onChange={() => setDraft({ ...draft, alsoOn: on ? draft.alsoOn.filter(x => x !== d) : [...draft.alsoOn, d] })} />
                          <span className="flex h-4 w-4 flex-none items-center justify-center">{on ? <Icon name="check" size={16} /> : <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border-[1.5px] border-pl-field" />}</span>{fmtDate(d, locale, { weekday: 'short', day: 'numeric' })}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              )}
              {leaveHints.map(u => (
                <p key={u.adult.id} aria-live="polite" className={`m-0 text-sm font-semibold ${u.left < 0 ? 'text-pl-gap' : 'text-pl-ink2'}`}>
                  {u.left < 0 ? t('leave.hintOver', { name: u.adult.name, days: -u.left }) : t('leave.hintLeft', { name: u.adult.name, days: u.left })}
                </p>
              ))}
              {error && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" type="submit">{t('saveBooking')}</Button>
                <Button onClick={() => setDraft(null)}>{t('cancel')}</Button>
              </div>
              <p className="m-0 text-xs text-pl-muted">{t('paintHint')}</p>
            </form>
          )}
        </>
      )}
    </section>
  )
}
