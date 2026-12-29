/** Annual leave: who is off when, and how many days it uses. */
import type { Adult, Minutes, PlanV2 } from './types'
import { planDates } from './coverage'
import { newId } from './edit'
import { isWeekend } from './time'

export interface LeaveUse {
  adult: Adult
  /** Days used, counted in halves. */
  used: number
  /** Allowance minus used. Negative when over. */
  left: number
  dates: string[]
}

function unionMinutes(ranges: [Minutes, Minutes][]): Minutes {
  let total = 0, cursor = -1
  for (const [a, b] of [...ranges].sort((x, y) => x[0] - y[0])) {
    const from = Math.max(a, cursor)
    if (b > from) { total += b - from; cursor = b }
  }
  return total
}

/**
 * Leave used by each adult. Up to half of the plan's day counts as half a day
 * off, anything longer as a whole one. Two children on the same day are still
 * one day of leave, and weekends and bank holidays use none.
 */
export function leaveUse(plan: PlanV2): LeaveUse[] {
  const adults = plan.adults || []
  if (!adults.length) return []
  const shown = new Set(planDates(plan).filter(d => !plan.locked[d] && !isWeekend(d)))
  const links = new Map(plan.activities.map(a => [a.id, a.leaveFor || []]))
  const dayLength = plan.day.end - plan.day.start
  return adults.map(adult => {
    const byDate = new Map<string, [Minutes, Minutes][]>()
    for (const b of plan.bookings) {
      if (!shown.has(b.date) || !links.get(b.activityId)?.includes(adult.id)) continue
      const from = Math.max(b.start, plan.day.start), to = Math.min(b.end, plan.day.end)
      if (to <= from) continue
      byDate.set(b.date, [...(byDate.get(b.date) || []), [from, to]])
    }
    let used = 0
    for (const ranges of byDate.values()) used += unionMinutes(ranges) * 2 <= dayLength ? 0.5 : 1
    return { adult, used, left: Math.round((adult.allowance - used) * 2) / 2, dates: [...byDate.keys()].sort() }
  })
}

/** Dates when two or more adults are off together. */
export function leaveTogether(plan: PlanV2): string[] {
  const seen = new Map<string, number>()
  for (const u of leaveUse(plan)) for (const d of u.dates) seen.set(d, (seen.get(d) || 0) + 1)
  return [...seen].filter(([, n]) => n > 1).map(([d]) => d).sort()
}

const toHalves = (n: number) => Math.max(0, Math.min(366, Math.round((Number(n) || 0) * 2) / 2))
const stamp = (plan: PlanV2, patch: Partial<PlanV2>): PlanV2 => ({ ...plan, ...patch, lastUpdated: new Date().toISOString() })

/**
 * Add an adult. They get their own "off work" activity, and a starter
 * "family holiday" activity counts for them too.
 */
export function addAdult(plan: PlanV2, name: string, allowance: number, offWorkName: string): PlanV2 {
  const id = newId('ad')
  const colours = ['#B07A12', '#8F3FA8', '#1C6E8C', '#A61E4D']
  const count = (plan.adults || []).length
  // The starter "Parent off work" becomes the first adult's, so nothing is listed twice.
  const starter = count === 0 ? plan.activities.find(a => a.id === 'cat_parent' && !a.leaveFor?.length) : undefined
  let activities = plan.activities.map(a =>
    a.id === starter?.id ? { ...a, name: offWorkName, leaveFor: [id] }
      : a.id === 'cat_hol' ? { ...a, leaveFor: [...(a.leaveFor || []), id] } : a)
  if (!starter) {
    activities = [...activities, { id: newId('a'), name: offWorkName, color: colours[count % colours.length], kind: 'care' as const, price: { amount: 0, per: 'free' as const }, leaveFor: [id] }]
  }
  return stamp(plan, { adults: [...(plan.adults || []), { id, name: name.trim(), allowance: toHalves(allowance) }], activities })
}

export function updateAdult(plan: PlanV2, id: string, patch: Partial<Omit<Adult, 'id'>>): PlanV2 {
  return stamp(plan, {
    adults: (plan.adults || []).map(a => (a.id === id ? { ...a, ...patch, allowance: toHalves(patch.allowance ?? a.allowance) } : a)),
  })
}

/** Stop counting an adult's leave. Their activities and bookings stay in the plan. */
export function removeAdult(plan: PlanV2, id: string): PlanV2 {
  return stamp(plan, {
    adults: (plan.adults || []).filter(a => a.id !== id),
    activities: plan.activities.map(a => (a.leaveFor?.includes(id) ? { ...a, leaveFor: a.leaveFor.filter(x => x !== id) } : a)),
  })
}
