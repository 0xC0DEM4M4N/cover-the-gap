import type { CalendarState } from '../types'
import { migrateState } from '../state'
import { DEFAULT_DAY, PLAN_VERSION, type Activity, type Booking, type DayWindow, type PlanV2 } from './types'

export const SCHOOL_ACTIVITY_ID = 'cat_sch'
export const BANK_ACTIVITY_ID = 'cat_bank'
export const FIRST_PERSON_ID = 'p_1'

export function isPlanV2(value: unknown): value is PlanV2 {
  return !!value && typeof value === 'object' && (value as { version?: unknown }).version === PLAN_VERSION
}

/** Where a v1 "morning" ends and "afternoon" starts: halfway through the day, on the hour. */
export function splitPoint(day: DayWindow): number {
  return Math.round((day.start + day.end) / 2 / 60) * 60
}

/**
 * Convert a v1 plan (one child, whole days or morning/afternoon halves) to v2.
 * Nothing is lost: whole days become bookings across the full day, halves
 * become bookings either side of the split point, and costs keep their v1
 * meaning (charged per booking).
 */
export function migrateV1ToV2(input: CalendarState, day: DayWindow = DEFAULT_DAY): PlanV2 {
  // Work on a copy; migrateState mutates.
  const v1: CalendarState = JSON.parse(JSON.stringify(input))
  migrateState(v1)

  const activities: Activity[] = (v1.categories || [])
    .filter(c => c.id !== BANK_ACTIVITY_ID)
    .map(c => ({
      id: c.id,
      name: c.name,
      color: c.color,
      price: { amount: Number(c.cost) || 0, per: Number(c.cost) > 0 ? 'session' : 'free' },
      kind: c.id === SCHOOL_ACTIVITY_ID ? 'school' : 'care',
    }))
  const known = new Set(activities.map(a => a.id))

  const mid = splitPoint(day)
  const bookings: Booking[] = []
  const locked: PlanV2['locked'] = {}
  let n = 0
  const add = (date: string, activityId: string | undefined, start: number, end: number) => {
    if (!activityId || !known.has(activityId)) return
    bookings.push({ id: `b_${++n}`, date, personIds: [FIRST_PERSON_ID], activityId, start, end })
  }

  for (const [date, evt] of Object.entries(v1.events || {})) {
    if (evt.type === 'locked') {
      locked[date] = { kind: 'bank', label: evt.label || '' }
    } else if (evt.type === 'fullDay') {
      add(date, evt.categoryId, day.start, day.end)
    } else if (evt.type === 'split') {
      add(date, evt.morningId, day.start, mid)
      add(date, evt.afternoonId, mid, day.end)
    }
  }
  bookings.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)

  const plan: PlanV2 = {
    version: PLAN_VERSION,
    name: v1.customerName || '',
    startDate: v1.startDate,
    endDate: v1.endDate,
    includeWeekends: !!v1.includeWeekends,
    day: { ...day },
    people: [{ id: FIRST_PERSON_ID, name: '' }],
    activities,
    bookings,
    locked,
    region: v1.holidaysCountry || 'auto',
    savedName: v1.savedName || '',
  }
  if (v1.currency) plan.currency = v1.currency
  if (v1.lastUpdated) plan.lastUpdated = v1.lastUpdated
  if (v1.editKey) plan.editKey = v1.editKey
  return plan
}

/** Accept anything we've ever stored or shared (v1 or v2) and return a v2 plan. */
export function toPlanV2(value: unknown): PlanV2 {
  if (isPlanV2(value)) return value
  return migrateV1ToV2(value as CalendarState)
}
