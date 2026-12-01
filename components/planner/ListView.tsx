'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { Person, PlanV2 } from '@/lib/plan/types'
import { bookingCosts, planCoverage, type DayCoverage } from '@/lib/plan/coverage'
import { formatDuration } from '@/lib/plan/time'
import { fmtDate, formatMoney, rangeLabel, weekStart } from '@/lib/plan/format'
import type { Selection, SelectMods } from './usePlannerView'
import { coverageLabel, coverageText } from './labels'
import { PersonDot } from './ui'
import { personColor } from '@/lib/plan/people'
import { personName } from './MonthView'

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

export default function ListView({ plan, dates, people, selection, onSelect, locale, isSelected, multi = false }: Props) {
  const t = useTranslations('planner')
  const acts = useMemo(() => new Map(plan.activities.map(a => [a.id, a])), [plan.activities])
  const ids = people.map(p => p.id)

  const weeks = useMemo(() => {
    const byDate = new Map<string, DayCoverage[]>()
    for (const c of planCoverage(plan, { personIds: ids })) {
      const l = byDate.get(c.date)
      if (l) l.push(c)
      else byDate.set(c.date, [c])
    }
    const groups = new Map<string, string[]>()
    for (const d of dates) {
      const w = weekStart(d)
      const l = groups.get(w)
      if (l) l.push(d)
      else groups.set(w, [d])
    }
    return [...groups.entries()].map(([w, ds]) => {
      const rows = ds.map(date => ({ date, covs: byDate.get(date) || [], cost: bookingCosts(plan, { personIds: ids, from: date, to: date }).total }))
      return {
        key: w,
        title: rangeLabel(ds[0], ds[ds.length - 1], locale),
        gap: rows.reduce((n, r) => n + r.covs.reduce((m, c) => m + c.gapMinutes, 0), 0),
        cost: rows.reduce((n, r) => n + r.cost, 0),
        rows,
      }
    })
  }, [plan, dates, ids.join(','), locale]) // eslint-disable-line react-hooks/exhaustive-deps

  const stamp = (gap: number) => gap > 0
    ? <span className="rounded-lg bg-pl-gapbg px-2.5 py-1 text-[13px] font-semibold text-pl-gap">{t('gapDuration', { duration: formatDuration(gap) })}</span>
    : <span className="rounded-lg bg-pl-okbg px-2.5 py-1 text-[13px] font-semibold text-pl-ok">{t('covered')}</span>

  const grid = { gridTemplateColumns: `110px repeat(${people.length}, minmax(180px, 1fr)) 90px 130px` }

  return (
    <div className="flex flex-col gap-7">
      {weeks.map(w => (
        <section key={w.key} className="pl-card overflow-hidden" aria-label={w.title}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 bg-pl-subtle px-[18px] py-3.5">
            <h3 className="m-0 font-display text-lg font-bold">{w.title}</h3>
            <div className="flex gap-2.5">{stamp(w.gap)}<span className="rounded-lg bg-pl-surface px-2.5 py-1 text-[13px] font-semibold">{formatMoney(w.cost, plan, locale)}</span></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left" style={{ minWidth: 520 + people.length * 180 }}>
              <thead>
                <tr className="text-xs font-semibold uppercase tracking-wide text-pl-muted">
                  <th scope="col" className="px-[18px] py-2.5 font-semibold">{t('day')}</th>
                  {people.map(p => (
                    <th key={p.id} scope="col" className="px-2 py-2.5 font-semibold">
                      <span className="inline-flex items-center gap-1.5"><PersonDot color={personColor(plan, p.id)} />{personName(plan, p.id, t)}</span>
                    </th>
                  ))}
                  <th scope="col" className="px-2 py-2.5 text-right font-semibold">{t('cost')}</th>
                  <th scope="col" className="px-[18px] py-2.5 font-semibold">{t('status')}</th>
                </tr>
              </thead>
              <tbody>
                {w.rows.map(r => {
                  const locked = plan.locked[r.date]
                  const gap = r.covs.reduce((n, c) => n + c.gapMinutes, 0)
                  return (
                    <tr key={r.date} className="border-t border-pl-line">
                      <th scope="row" className="px-[18px] py-3 text-sm font-semibold">{fmtDate(r.date, locale, { weekday: 'short', day: 'numeric', month: 'short' })}</th>
                      {locked
                        ? <td colSpan={people.length} className="px-2 py-3 text-sm text-pl-muted">{locked.label || t('bankHoliday')}</td>
                        : people.map(p => {
                          const c = r.covs.find(x => x.personId === p.id)
                          if (!c) return <td key={p.id} />
                          const selected = isSelected ? isSelected(r.date, p.id) : selection?.date === r.date && selection.personId === p.id
                          return (
                            <td key={p.id} className="px-2 py-2">
                              <button
                                type="button"
                                onClick={e => onSelect({ date: r.date, personId: p.id }, { shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey })}
                                aria-pressed={selected}
                                aria-label={`${personName(plan, p.id, t)}, ${fmtDate(r.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}: ${coverageLabel(c, acts, t)}`}
                                className={`relative flex w-full flex-col gap-1.5 rounded-lg p-1.5 text-left ${selected ? 'bg-pl-subtle shadow-[inset_0_0_0_2.5px_var(--pl-ink)]' : 'hover:bg-pl-subtle'}`}
                              >
                                <span className="flex h-3 w-full gap-0.5 overflow-hidden rounded" aria-hidden="true">
                                  {c.segments.map((s, i) => (
                                    <span key={i} className={s.activityId ? '' : 'pl-hatch'} style={{ flex: `${s.end - s.start} 1 0`, ...(s.activityId ? { background: acts.get(s.activityId)?.color } : {}) }} />
                                  ))}
                                </span>
                                <span className="text-[13px] leading-snug text-pl-ink2" aria-hidden="true">{coverageText(c, acts, t)}</span>
                              </button>
                            </td>
                          )
                        })}
                      <td className="px-2 py-3 text-right text-sm font-semibold">{locked ? '' : formatMoney(r.cost, plan, locale)}</td>
                      <td className="px-[18px] py-3">{locked ? null : stamp(gap)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
