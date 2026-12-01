import type { Activity, Booking, DayWindow, Minutes, Person, PlanV2 } from './types'
import { datesBetween, isWeekend } from './time'

/** One stretch of a person's day: either booked with an activity, or a gap (`activityId: null`). */
export interface Segment {
  start: Minutes
  end: Minutes
  activityId: string | null
  bookingId?: string
}

export interface DayCoverage {
  date: string
  personId: string
  window: DayWindow
  /** In order, back to back from window.start to window.end. Empty on locked days. */
  segments: Segment[]
  gapMinutes: Minutes
  /** Bank holiday or similar: needs no cover. */
  locked: boolean
  /** Every minute is school: not a day that needs planning. */
  schoolDay: boolean
  /** Booking ids that clash with an earlier booking for this person (the earlier one wins on the board). */
  overlaps: string[]
}

export function windowFor(plan: PlanV2, person: Person): DayWindow {
  return person.day ?? plan.day
}

/** The dates the plan shows, respecting the weekends setting. */
export function planDates(plan: PlanV2): string[] {
  const all = datesBetween(plan.startDate, plan.endDate)
  return plan.includeWeekends ? all : all.filter(d => !isWeekend(d))
}

function bookingsByDayPerson(plan: PlanV2): Map<string, Booking[]> {
  const map = new Map<string, Booking[]>()
  for (const b of plan.bookings) {
    for (const pid of b.personIds) {
      const key = b.date + '|' + pid
      const list = map.get(key)
      if (list) list.push(b)
      else map.set(key, [b])
    }
  }
  return map
}

function activityIndex(plan: PlanV2): Map<string, Activity> {
  return new Map(plan.activities.map(a => [a.id, a]))
}

function computeDay(plan: PlanV2, date: string, person: Person, bookings: Booking[], acts: Map<string, Activity>): DayCoverage {
  const window = windowFor(plan, person)
  if (plan.locked[date]) {
    return { date, personId: person.id, window, segments: [], gapMinutes: 0, locked: true, schoolDay: false, overlaps: [] }
  }

  const sorted = bookings
    .filter(b => acts.has(b.activityId) && b.end > b.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const segments: Segment[] = []
  const overlaps: string[] = []
  let cursor = window.start
  for (const b of sorted) {
    const start = Math.max(b.start, window.start)
    const end = Math.min(b.end, window.end)
    if (end <= start) continue // entirely outside the hours that need cover
    if (start < cursor) {
      overlaps.push(b.id)
      if (end <= cursor) continue
    }
    const from = Math.max(start, cursor)
    if (from > cursor) segments.push({ start: cursor, end: from, activityId: null })
    segments.push({ start: from, end, activityId: b.activityId, bookingId: b.id })
    cursor = end
  }
  if (cursor < window.end) segments.push({ start: cursor, end: window.end, activityId: null })

  const gapMinutes = segments.filter(s => !s.activityId).reduce((n, s) => n + s.end - s.start, 0)
  const schoolDay = gapMinutes === 0 && segments.length > 0 && segments.every(s => s.activityId && acts.get(s.activityId)?.kind === 'school')
  return { date, personId: person.id, window, segments, gapMinutes, locked: false, schoolDay, overlaps }
}

/** Coverage for one person on one date. */
export function dayCoverage(plan: PlanV2, date: string, personId: string): DayCoverage {
  const person = plan.people.find(p => p.id === personId)
  if (!person) throw new Error(`Unknown person ${personId}`)
  const bookings = plan.bookings.filter(b => b.date === date && b.personIds.includes(personId))
  return computeDay(plan, date, person, bookings, activityIndex(plan))
}

export interface CoverageOptions {
  /** Limit to these people (e.g. the child filter). Defaults to everyone. */
  personIds?: string[]
  /** Limit to a date range inside the plan (inclusive). */
  from?: string
  to?: string
}

/** Coverage for every shown date × selected person. */
export function planCoverage(plan: PlanV2, opts: CoverageOptions = {}): DayCoverage[] {
  const people = opts.personIds ? plan.people.filter(p => opts.personIds!.includes(p.id)) : plan.people
  const dates = planDates(plan).filter(d => (!opts.from || d >= opts.from) && (!opts.to || d <= opts.to))
  const index = bookingsByDayPerson(plan)
  const acts = activityIndex(plan)
  const out: DayCoverage[] = []
  for (const date of dates) {
    for (const person of people) {
      out.push(computeDay(plan, date, person, index.get(date + '|' + person.id) || [], acts))
    }
  }
  return out
}

/**
 * What a set of bookings costs. Costs are per child: a booking covering two
 * siblings is charged twice. Bookings outside the plan's shown dates (e.g. on
 * a weekend when weekends are hidden) are not charged.
 */
export function bookingCosts(plan: PlanV2, opts: CoverageOptions = {}): { total: number; byPerson: Record<string, number>; byActivity: Record<string, number> } {
  const acts = activityIndex(plan)
  const shown = new Set(planDates(plan))
  const people = new Set(opts.personIds ?? plan.people.map(p => p.id))
  const byPerson: Record<string, number> = {}
  const byActivity: Record<string, number> = {}
  const chargedDay = new Set<string>()
  let total = 0
  for (const b of plan.bookings) {
    if (!shown.has(b.date) || plan.locked[b.date]) continue
    if ((opts.from && b.date < opts.from) || (opts.to && b.date > opts.to)) continue
    const a = acts.get(b.activityId)
    if (!a) continue
    for (const pid of b.personIds) {
      if (!people.has(pid)) continue
      let cost = 0
      if (a.price.per === 'session') cost = a.price.amount
      else if (a.price.per === 'hour') cost = a.price.amount * Math.max(0, b.end - b.start) / 60
      else if (a.price.per === 'day') {
        const key = `${b.date}|${pid}|${a.id}`
        if (!chargedDay.has(key)) { chargedDay.add(key); cost = a.price.amount }
      }
      if (!cost) continue
      byPerson[pid] = (byPerson[pid] || 0) + cost
      byActivity[a.id] = (byActivity[a.id] || 0) + cost
      total += cost
    }
  }
  const round = (n: number) => Math.round(n * 100) / 100
  for (const k of Object.keys(byPerson)) byPerson[k] = round(byPerson[k])
  for (const k of Object.keys(byActivity)) byActivity[k] = round(byActivity[k])
  return { total: round(total), byPerson, byActivity }
}

export interface PlanSummary {
  /** Dates that need planning: shown, not a bank holiday, and not a full school day for everyone selected. */
  daysToCover: number
  uncoveredMinutes: Minutes
  /** Dates where at least one selected person has a gap. */
  daysWithGaps: number
  cost: ReturnType<typeof bookingCosts>
  /** Cost divided by days to cover (0 when there are none). */
  averagePerDay: number
  /** Minutes booked per activity, for the "used this week" list. */
  minutesByActivity: Record<string, Minutes>
  overlaps: number
}

export function planSummary(plan: PlanV2, opts: CoverageOptions = {}): PlanSummary {
  const days = planCoverage(plan, opts)
  const byDate = new Map<string, DayCoverage[]>()
  for (const d of days) {
    const list = byDate.get(d.date)
    if (list) list.push(d)
    else byDate.set(d.date, [d])
  }
  let daysToCover = 0, daysWithGaps = 0, uncoveredMinutes = 0, overlaps = 0
  const minutesByActivity: Record<string, Minutes> = {}
  for (const list of byDate.values()) {
    const needsPlanning = list.some(d => !d.locked && !d.schoolDay)
    if (needsPlanning) daysToCover++
    if (list.some(d => d.gapMinutes > 0)) daysWithGaps++
    for (const d of list) {
      uncoveredMinutes += d.gapMinutes
      overlaps += d.overlaps.length
      for (const s of d.segments) {
        if (s.activityId) minutesByActivity[s.activityId] = (minutesByActivity[s.activityId] || 0) + s.end - s.start
      }
    }
  }
  const cost = bookingCosts(plan, opts)
  return {
    daysToCover,
    uncoveredMinutes,
    daysWithGaps,
    cost,
    averagePerDay: daysToCover ? Math.round((cost.total / daysToCover) * 100) / 100 : 0,
    minutesByActivity,
    overlaps,
  }
}
