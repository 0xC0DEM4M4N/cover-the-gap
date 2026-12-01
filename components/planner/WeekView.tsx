'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { Person, PlanV2 } from '@/lib/plan/types'
import { planCoverage, type DayCoverage } from '@/lib/plan/coverage'
import { formatTime } from '@/lib/plan/time'
import { fmtDate, shortDay } from '@/lib/plan/format'
import { textOn } from '@/lib/plan/color'
import type { Selection, SelectMods } from './usePlannerView'
import { coverageLabel } from './labels'
import { PersonDot } from './ui'
import { personColor } from '@/lib/plan/people'

const BOARD_HEIGHT = 420

export function axisFor(plan: PlanV2, people: Person[]) {
  let start = plan.day.start, end = plan.day.end
  for (const p of people) {
    if (p.day) { start = Math.min(start, p.day.start); end = Math.max(end, p.day.end) }
  }
  return { start, end }
}

function hourTicks(start: number, end: number): number[] {
  const span = (end - start) / 60
  const every = span <= 6 ? 60 : span <= 12 ? 120 : 180
  const first = Math.ceil(start / every) * every
  const out: number[] = []
  for (let m = first; m <= end; m += every) out.push(m)
  return out
}

interface Props {
  plan: PlanV2
  dates: string[]
  people: Person[]
  selection: Selection | null
  onSelect: (sel: Selection, mods?: SelectMods, opts?: { wholeDay?: boolean }) => void
  /** Whether a child's day is selected; covers several while picking more than one. */
  isSelected?: (date: string, personId: string) => boolean
  multi?: boolean
  locale: string
}

export default function WeekView({ plan, dates, people, selection, onSelect, locale, isSelected, multi = false }: Props) {
  const t = useTranslations('planner')
  const axis = axisFor(plan, people)
  const total = axis.end - axis.start
  const px = BOARD_HEIGHT / total
  const ticks = hourTicks(axis.start, axis.end)
  const acts = useMemo(() => new Map(plan.activities.map(a => [a.id, a])), [plan.activities])
  const coverage = useMemo(() => {
    const map = new Map<string, DayCoverage>()
    if (!dates.length) return map
    for (const d of planCoverage(plan, { personIds: people.map(p => p.id), from: dates[0], to: dates[dates.length - 1] })) map.set(d.date + '|' + d.personId, d)
    return map
  }, [plan, people, dates])

  const cols = `56px repeat(${dates.length}, minmax(${people.length > 2 ? 150 : 112}px, 1fr))`

  return (
    <div className="overflow-x-auto">
      <div className="grid gap-x-2.5" style={{ gridTemplateColumns: cols, minWidth: 56 + dates.length * (people.length > 2 ? 160 : 120) }}>
        <div />
        {dates.map(date => (
          <div key={date} className="pb-2">
            <div className="text-sm font-semibold">{shortDay(date, locale)}</div>
            <div className="grid gap-1 text-[11px] font-semibold text-pl-muted" style={{ gridTemplateColumns: `repeat(${people.length}, minmax(0, 1fr))` }}>
              {people.map(p => (
                <span key={p.id} className="flex min-w-0 items-center gap-1">
                  <PersonDot color={personColor(plan, p.id)} size={8} />
                  <span className="truncate">{p.name || t('personFallback', { n: plan.people.indexOf(p) + 1 })}</span>
                </span>
              ))}
            </div>
          </div>
        ))}

        <div className="relative text-[11px] text-pl-muted" style={{ height: BOARD_HEIGHT }} aria-hidden="true">
          {ticks.map(m => (
            <span key={m} className={`absolute right-1 ${m === axis.start ? '' : m === axis.end ? '-translate-y-full' : '-translate-y-1/2'}`} style={{ top: (m - axis.start) * px }}>{formatTime(m)}</span>
          ))}
        </div>

        {dates.map(date => {
          const locked = plan.locked[date]
          if (locked) {
            return (
              <div key={date} className="rounded-xl bg-pl-off flex items-center justify-center text-center p-2 text-[13px] font-semibold text-pl-muted" style={{ height: BOARD_HEIGHT }}>
                {locked.label || t('bankHoliday')}
              </div>
            )
          }
          return (
            <div key={date} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${people.length}, minmax(0, 1fr))`, height: BOARD_HEIGHT }}>
              {people.map(person => {
                const cov = coverage.get(date + '|' + person.id)
                if (!cov) return <div key={person.id} />
                const selected = isSelected ? isSelected(date, person.id) : selection?.date === date && selection.personId === person.id
                const name = person.name || t('personFallback', { n: plan.people.indexOf(person) + 1 })
                const label = `${name}, ${fmtDate(date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}: ${coverageLabel(cov, acts, t)}`
                return (
                  <button
                    key={person.id}
                    type="button"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={e => onSelect({ date, personId: person.id }, { shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey })}
                    className={`relative rounded-lg overflow-hidden bg-pl-off text-left ${selected ? 'pl-lift' : ''}`}
                  >
                    {cov.segments.map((s, i) => {
                      const top = (s.start - axis.start) * px
                      const height = Math.max(0, (s.end - s.start) * px - 2)
                      const a = s.activityId ? acts.get(s.activityId) : null
                      const showName = height >= 22
                      const showTime = height >= 44
                      return (
                        <div
                          key={i}
                          aria-hidden="true"
                          className={`absolute left-0 right-0 flex flex-col items-center justify-center gap-0.5 px-1 text-center text-[11px] font-bold leading-tight overflow-hidden ${a ? '' : 'pl-hatch'}`}
                          style={{ top: top + 1, height, ...(a ? { background: a.color, color: textOn(a.color) } : {}) }}
                        >
                          {showName && <span className="line-clamp-2">{a ? a.name : t('uncovered')}</span>}
                          {showTime && <span className="font-medium opacity-90">{formatTime(s.start)}–{formatTime(s.end)}</span>}
                        </div>
                      )
                    })}
                    {selected && <span aria-hidden="true" className="pl-selected-ring" />}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
