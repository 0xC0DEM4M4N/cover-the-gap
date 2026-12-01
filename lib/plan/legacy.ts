/**
 * v2 → v1 for the parts of the app that still think in whole days and
 * morning/afternoon halves (the compare page). Lossy by design: one person at
 * a time, and each half of the day shows whichever activity covers most of it.
 */
import type { CalendarEvent, CalendarState } from '../types'
import { dayCoverage, planDates } from './coverage'
import { splitPoint } from './migrate'
import type { PlanV2 } from './types'

function dominant(segments: { start: number; end: number; activityId: string | null }[], from: number, to: number): string | undefined {
  const minutes = new Map<string, number>()
  let gap = 0
  for (const s of segments) {
    const overlap = Math.min(s.end, to) - Math.max(s.start, from)
    if (overlap <= 0) continue
    if (s.activityId) minutes.set(s.activityId, (minutes.get(s.activityId) || 0) + overlap)
    else gap += overlap
  }
  let best: string | undefined
  let bestMin = 0
  for (const [id, m] of minutes) if (m > bestMin) { best = id; bestMin = m }
  return best && bestMin >= gap ? best : undefined
}

export function toLegacyV1(plan: PlanV2, personId = plan.people[0]?.id): CalendarState {
  const events: Record<string, CalendarEvent> = {}
  for (const [date, l] of Object.entries(plan.locked)) events[date] = { type: 'locked', label: l.label, subtype: 'bank' }
  if (personId) {
    for (const date of planDates(plan)) {
      if (plan.locked[date]) continue
      const cov = dayCoverage(plan, date, personId)
      const mid = splitPoint(cov.window)
      const am = dominant(cov.segments, cov.window.start, mid)
      const pm = dominant(cov.segments, mid, cov.window.end)
      if (!am && !pm) continue
      if (am && am === pm) events[date] = { type: 'fullDay', categoryId: am }
      else events[date] = { type: 'split', ...(am ? { morningId: am } : {}), ...(pm ? { afternoonId: pm } : {}) }
    }
  }
  const person = plan.people.find(p => p.id === personId)
  const suffix = plan.people.length > 1 && person?.name ? ` – ${person.name}` : ''
  return {
    customerName: (plan.name || '') + suffix,
    startDate: plan.startDate,
    endDate: plan.endDate,
    includeWeekends: plan.includeWeekends,
    categories: plan.activities.map(a => ({ id: a.id, name: a.name, color: a.color, cost: a.price.per === 'free' ? 0 : a.price.amount })),
    holidaysCountry: plan.region,
    ...(plan.currency ? { currency: plan.currency } : {}),
    savedName: plan.savedName,
    events,
  }
}
