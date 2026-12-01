'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { Person, PlanV2 } from '@/lib/plan/types'
import { planCoverage } from '@/lib/plan/coverage'
import { formatTime } from '@/lib/plan/time'
import { fmtDate } from '@/lib/plan/format'
import { textOn } from '@/lib/plan/color'
import type { Selection, SelectMods } from './usePlannerView'
import { personName } from './MonthView'
import { coverageLabel } from './labels'
import { PersonDot } from './ui'
import { personColor } from '@/lib/plan/people'
import { axisFor } from './WeekView'

interface Props {
  plan: PlanV2
  dates: string[]
  day: string
  people: Person[]
  selection: Selection | null
  onDay: (date: string) => void
  onSelect: (sel: Selection, mods?: SelectMods, opts?: { wholeDay?: boolean }) => void
  /** Whether a child's day is selected; covers several while picking more than one. */
  isSelected?: (date: string, personId: string) => boolean
  multi?: boolean
  locale: string
}

/** Small screens: a strip of the week's days, then one column per child for the chosen day. */
export default function PhoneDayView({ plan, dates, day, people, selection, onDay, onSelect, locale, isSelected, multi = false }: Props) {
  const t = useTranslations('planner')
  const acts = useMemo(() => new Map(plan.activities.map(a => [a.id, a])), [plan.activities])
  const ids = people.map(p => p.id)
  const week = useMemo(() => planCoverage(plan, { personIds: ids, from: dates[0], to: dates[dates.length - 1] }), [plan, ids.join(','), dates]) // eslint-disable-line react-hooks/exhaustive-deps
  const axis = axisFor(plan, people)
  const total = axis.end - axis.start
  const today = week.filter(c => c.date === day)
  const locked = plan.locked[day]

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label={t('chooseDay')} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))` }}>
        {dates.map(d => {
          const sel = d === day
          const picked = multi && !!isSelected && people.some(p => isSelected(d, p.id))
          const covs = week.filter(c => c.date === d)
          return (
            <button key={d} type="button" role="tab" aria-selected={sel} onClick={() => onDay(d)}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-xl ${sel ? 'bg-pl-ink text-pl-bg' : 'bg-pl-surface text-pl-ink'} ${picked ? 'ring-2 ring-inset ring-pl-accent' : ''}`}>
              <span className="text-[11px] font-semibold opacity-80">{fmtDate(d, locale, { weekday: 'short' })}</span>
              <span className="text-[17px] font-bold">{fmtDate(d, locale, { day: 'numeric' })}</span>
              <span className="flex w-8 gap-0.5" aria-hidden="true">
                {covs.map(c => <span key={c.personId} className={`h-1 flex-1 rounded-sm ${c.gapMinutes ? 'bg-pl-gap' : 'bg-pl-ok'}`} />)}
              </span>
            </button>
          )
        })}
      </div>

      {locked ? (
        <div className="pl-card p-6 text-center font-semibold text-pl-muted">{locked.label || t('bankHoliday')}</div>
      ) : (
        <div className="grid gap-2" style={{ gridTemplateColumns: `40px repeat(${people.length}, minmax(0, 1fr))` }}>
          <span />
          {people.map(p => (
            <span key={p.id} className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold">
              <PersonDot color={personColor(plan, p.id)} />
              <span className="truncate">{personName(plan, p.id, t)}</span>
            </span>
          ))}
          <div className="flex h-[440px] flex-col justify-between text-[11px] text-pl-muted" aria-hidden="true">
            <span>{formatTime(axis.start)}</span><span>{formatTime(Math.round((axis.start + axis.end) / 120) * 60)}</span><span>{formatTime(axis.end)}</span>
          </div>
          {people.map(p => {
            const c = today.find(x => x.personId === p.id)
            if (!c) return <div key={p.id} />
            const selected = isSelected ? isSelected(day, p.id) : selection?.date === day && selection.personId === p.id
            return (
              <button key={p.id} type="button" onClick={e => onSelect({ date: day, personId: p.id }, { shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey })} aria-pressed={selected}
                aria-label={`${personName(plan, p.id, t)}: ${coverageLabel(c, acts, t)}`}
                className={`relative h-[440px] overflow-hidden rounded-xl bg-pl-off ${selected ? 'pl-lift' : ''}`}>
                {c.segments.map((s, i) => {
                  const a = s.activityId ? acts.get(s.activityId) : null
                  const top = ((s.start - axis.start) / total) * 100
                  const height = ((s.end - s.start) / total) * 100
                  return (
                    <span key={i} aria-hidden="true"
                      className={`absolute left-0 right-0 flex flex-col items-start justify-center overflow-hidden rounded-[10px] px-2.5 text-left ${a ? '' : 'pl-hatch'}`}
                      style={{ top: `calc(${top}% + 1.5px)`, height: `calc(${height}% - 3px)`, ...(a ? { background: a.color, color: textOn(a.color) } : {}) }}>
                      {height > 6 && <span className="text-[13px] font-bold leading-tight">{a ? a.name : t('uncovered')}</span>}
                      {height > 11 && <span className="text-xs opacity-90">{formatTime(s.start)}–{formatTime(s.end)}</span>}
                      {!a && height > 9 && <span className="text-xs font-bold underline">{t('tapToFill')}</span>}
                    </span>
                  )
                })}
                {selected && <span aria-hidden="true" className="pl-selected-ring" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
