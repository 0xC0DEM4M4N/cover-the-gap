'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { Person, PlanV2 } from '@/lib/plan/types'
import { bookingCosts, planCoverage, type DayCoverage } from '@/lib/plan/coverage'
import { formatDuration } from '@/lib/plan/time'
import { addDays, fmtDate, formatMoney, monthStart, toDate, weekStart } from '@/lib/plan/format'
import { isWeekend } from '@/lib/plan/time'
import type { Selection, SelectMods } from './usePlannerView'
import { coverageLabel } from './labels'
import { personColor, shortLabels } from '@/lib/plan/people'
import { PersonTag } from './ui'

interface Props {
  plan: PlanV2
  anchor: string
  people: Person[]
  selection: Selection | null
  onSelect: (sel: Selection, mods?: SelectMods, opts?: { wholeDay?: boolean }) => void
  /** Whether a child's day is selected; covers several while picking more than one. */
  isSelected?: (date: string, personId: string) => boolean
  multi?: boolean
  locale: string
}

export default function MonthView({ plan, anchor, people, selection, onSelect, locale, isSelected, multi = false }: Props) {
  const t = useTranslations('planner')
  const acts = useMemo(() => new Map(plan.activities.map(a => [a.id, a])), [plan.activities])
  const first = monthStart(anchor)
  const month = toDate(first).getMonth()
  const cols = plan.includeWeekends ? 7 : 5

  // Calendar grid: from the Monday on/before the 1st to the end of the month.
  const days = useMemo(() => {
    const out: string[] = []
    let d = weekStart(first)
    while (toDate(d).getMonth() === month || d < first) {
      if (plan.includeWeekends || !isWeekend(d)) out.push(d)
      d = addDays(d, 1)
    }
    return out
  }, [first, month, plan.includeWeekends])

  const coverage = useMemo(() => {
    const map = new Map<string, DayCoverage[]>()
    for (const c of planCoverage(plan, { personIds: people.map(p => p.id), from: days[0], to: days[days.length - 1] })) {
      const list = map.get(c.date)
      if (list) list.push(c)
      else map.set(c.date, [c])
    }
    return map
  }, [plan, people, days])

  const tags = useMemo(() => {
    const labels = shortLabels(plan.people.map((p, i) => p.name || String(i + 1)))
    return new Map(plan.people.map((p, i) => [p.id, labels[i]]))
  }, [plan.people])

  const weekdayNames = days.slice(0, cols).map(d => fmtDate(d, locale, { weekday: 'short' }))

  return (
    <div className="overflow-x-auto">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(110px, 1fr))`, minWidth: cols * 118 }}>
        {weekdayNames.map(n => <div key={n} className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-pl-muted">{n}</div>)}
        {days.map(date => {
          const inMonth = toDate(date).getMonth() === month
          const inPlan = date >= plan.startDate && date <= plan.endDate
          const dayNum = toDate(date).getDate()
          if (!inMonth) return <div key={date} aria-hidden="true" />
          if (!inPlan) {
            return (
              <div key={date} className="min-h-[104px] rounded-xl bg-pl-off p-2.5 text-pl-muted">
                <div className="text-sm font-semibold">{dayNum}</div>
                <div className="text-xs">{t('outsidePlan')}</div>
              </div>
            )
          }
          const locked = plan.locked[date]
          const covs = coverage.get(date) || []
          const gap = covs.reduce((n, c) => n + c.gapMinutes, 0)
          const cost = bookingCosts(plan, { personIds: people.map(p => p.id), from: date, to: date }).total
          const childSelected = (id: string) => (isSelected ? isSelected(date, id) : selection?.date === date && selection.personId === id)
          const allSelected = people.every(p => childSelected(p.id))
          const anySelected = people.some(p => childSelected(p.id))
          const empty = !locked && covs.length > 0 && covs.every(c => c.segments.every(seg => !seg.activityId))
          const firstAct = covs[0]?.segments.find(s => s.activityId)?.activityId
          const summary = locked ? (locked.label || t('bankHoliday')) : firstAct ? acts.get(firstAct)?.name : ''
          const longDate = fmtDate(date, locale, { weekday: 'long', day: 'numeric', month: 'long' })
          const label = `${longDate}. ` +
            (locked ? summary : covs.map(c => `${personName(plan, c.personId, t)}: ${coverageLabel(c, acts, t)}`).join('. '))
          const mods = (e: React.MouseEvent) => ({ shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey })
          const dayPerson = selection?.personId && people.some(p => p.id === selection.personId) ? selection.personId : people[0].id
          return (
            <div
              key={date}
              className={`min-h-[104px] rounded-xl p-1 flex flex-col transition-shadow ${
                (multi ? allSelected : anySelected) && !locked
                  ? 'bg-pl-surface ring-[2.5px] ring-inset ring-pl-ink pl-lift'
                  : locked ? 'bg-pl-off'
                  : empty ? 'border-[1.5px] border-dashed border-pl-gapedge'
                  : 'bg-pl-surface ring-1 ring-inset ring-pl-line'
              }`}
            >
              <button
                type="button"
                aria-label={label}
                aria-pressed={multi ? allSelected : undefined}
                onClick={e => onSelect({ date, personId: dayPerson }, mods(e), { wholeDay: true })}
                className="flex flex-1 flex-col gap-1 rounded-lg p-1.5 text-left hover:bg-pl-subtle"
              >
                <span className="flex w-full items-center justify-between gap-1.5" aria-hidden="true">
                  <span className="text-sm font-bold">{dayNum}</span>
                  {!locked && !empty && (gap
                    ? <span className="inline-flex items-center gap-1 text-[11px] font-bold text-pl-gap"><span className="pl-hatch h-2 w-2 rounded-full" />{t('gapDuration', { duration: formatDuration(gap) })}</span>
                    : cost > 0 && <span className="text-xs font-semibold text-pl-muted">{formatMoney(cost, plan, locale)}</span>)}
                </span>
                <span className={`min-h-4 w-full truncate text-xs ${empty ? 'font-semibold text-pl-gap' : 'text-pl-muted'}`} aria-hidden="true">{empty ? t('nothingBooked') : summary}</span>
              </button>
              {!locked && (
                <div className="flex flex-col gap-0.5 px-0.5 pb-0.5">
                  {covs.map(c => {
                    const on = childSelected(c.personId)
                    const name = personName(plan, c.personId, t)
                    return (
                      <button
                        key={c.personId}
                        type="button"
                        aria-label={`${name}, ${longDate}: ${coverageLabel(c, acts, t)}`}
                        aria-pressed={on}
                        onClick={e => onSelect({ date, personId: c.personId }, mods(e))}
                        className={`grid min-h-[24px] grid-cols-[auto_minmax(0,1fr)] items-center gap-1.5 rounded-md px-1 ${on ? 'bg-pl-subtle shadow-[inset_0_0_0_2px_var(--pl-ink)]' : 'hover:bg-pl-subtle'}`}
                      >
                        <PersonTag color={personColor(plan, c.personId)} label={tags.get(c.personId) || ''} className="min-w-[30px]" />
                        <span className="flex h-2.5 gap-px overflow-hidden rounded-[3px]" aria-hidden="true">
                          {c.segments.map((s, i) => (
                            <span key={i} className={s.activityId ? '' : empty ? 'border border-dashed border-pl-gapedge' : 'bg-pl-gapbg shadow-[inset_0_0_0_1px_var(--pl-gap-edge)]'} style={{ flex: `${s.end - s.start} 1 0`, ...(s.activityId ? { background: acts.get(s.activityId)?.color } : {}) }} />
                          ))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function personName(plan: PlanV2, id: string, t: (k: string, v?: Record<string, string | number>) => string): string {
  const i = plan.people.findIndex(p => p.id === id)
  const p = plan.people[i]
  return p?.name || t('personFallback', { n: i + 1 })
}
