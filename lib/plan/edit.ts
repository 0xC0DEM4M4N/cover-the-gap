/**
 * Pure edits on a v2 plan. Every function returns a new plan and never mutates its input,
 * so React state updates stay predictable and everything here is easy to test.
 */
import type { Activity, Booking, DayWindow, LockedDay, Minutes, Person, PlanV2, Price } from './types'
import { PERSON_COLOURS, nextPersonColor } from './people'
import { DEFAULT_DAY, PLAN_VERSION } from './types'

let counter = 0
export function newId(prefix: string): string {
  counter = (counter + 1) % 1e6
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${Date.now().toString(36)}${rand}${counter.toString(36)}`
}

export const ACTIVITY_COLOURS = ['#2B5FD9', '#7C4DDB', '#0B7C8C', '#B07A12', '#C2255C', '#2F7D32', '#8F3FA8', '#D9480F', '#1C6E8C', '#5C6AC4', '#A61E4D', '#4D7C0F']

export interface NewPlanInput {
  name?: string
  startDate: string
  endDate: string
  day?: DayWindow
  people?: { name: string; age?: number }[]
  activities?: Activity[]
  includeWeekends?: boolean
  region?: string
  currency?: string
}

export function starterActivities(names: { camp: string; grandparents: string; parentOff: string; holiday: string; school: string }): Activity[] {
  return [
    { id: 'cat_camp', name: names.camp, color: '#2B5FD9', kind: 'care', price: { amount: 0, per: 'day' } },
    { id: 'cat_gran', name: names.grandparents, color: '#7C4DDB', kind: 'care', price: { amount: 0, per: 'free' } },
    { id: 'cat_parent', name: names.parentOff, color: '#B07A12', kind: 'care', price: { amount: 0, per: 'free' } },
    { id: 'cat_hol', name: names.holiday, color: '#0B7C8C', kind: 'care', price: { amount: 0, per: 'free' } },
    { id: 'cat_sch', name: names.school, color: '#5C8FB8', kind: 'school', price: { amount: 0, per: 'free' } },
  ]
}

export function createPlan(input: NewPlanInput): PlanV2 {
  const people: Person[] = (input.people && input.people.length ? input.people : [{ name: '' }])
    .map((p, i) => ({ id: `p_${i + 1}`, name: p.name.trim(), color: PERSON_COLOURS[i % PERSON_COLOURS.length], ...(p.age != null ? { age: p.age } : {}) }))
  return {
    version: PLAN_VERSION,
    name: (input.name || '').trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    includeWeekends: !!input.includeWeekends,
    day: { ...(input.day || DEFAULT_DAY) },
    people,
    activities: input.activities ? input.activities.map(a => ({ ...a, price: { ...a.price } })) : [],
    bookings: [],
    locked: {},
    region: input.region || 'auto',
    ...(input.currency ? { currency: input.currency } : {}),
    savedName: (input.name || '').trim(),
  }
}

function touch(plan: PlanV2, patch: Partial<PlanV2>): PlanV2 {
  return { ...plan, ...patch, lastUpdated: new Date().toISOString() }
}

// ---------------------------------------------------------------- bookings

/**
 * Remove [start, end) on `date` for the given people from existing bookings,
 * trimming or splitting bookings that only partly overlap. Bookings shared with
 * other people are split so those people keep their time.
 */
export function clearRange(plan: PlanV2, date: string, personIds: string[], start: Minutes, end: Minutes): PlanV2 {
  if (end <= start || personIds.length === 0) return plan
  const target = new Set(personIds)
  const out: Booking[] = []
  let changed = false
  for (const b of plan.bookings) {
    const affected = b.personIds.filter(p => target.has(p))
    if (b.date !== date || affected.length === 0 || b.end <= start || b.start >= end) {
      out.push(b)
      continue
    }
    changed = true
    const others = b.personIds.filter(p => !target.has(p))
    if (others.length) out.push({ ...b, id: newId('b'), personIds: others })
    if (b.start < start) out.push({ ...b, id: newId('b'), personIds: affected, end: start })
    if (b.end > end) out.push({ ...b, id: newId('b'), personIds: affected, start: end })
  }
  return changed ? touch(plan, { bookings: out }) : plan
}

export interface PaintInput {
  date: string
  personIds: string[]
  activityId: string
  start: Minutes
  end: Minutes
  note?: string
}

/** Book an activity for a time range, replacing whatever those people had booked in that range. */
export function paintBooking(plan: PlanV2, input: PaintInput): PlanV2 {
  const { date, personIds, activityId, start, end } = input
  if (end <= start || personIds.length === 0) return plan
  if (!plan.activities.some(a => a.id === activityId)) return plan
  const cleared = clearRange(plan, date, personIds, start, end)
  const booking: Booking = { id: newId('b'), date, personIds: [...personIds], activityId, start, end, ...(input.note ? { note: input.note } : {}) }
  return touch(cleared, { bookings: mergeAdjacent([...cleared.bookings, booking]) })
}

/** Same as paintBooking, for several dates at once (the "also on these days" option). */
export function paintBookings(plan: PlanV2, dates: string[], input: Omit<PaintInput, 'date'>): PlanV2 {
  return dates.reduce((p, date) => paintBooking(p, { ...input, date }), plan)
}

/** Join back-to-back bookings of the same activity for the same people, so painting 08–13 then 13–18 gives one block. */
export function mergeAdjacent(bookings: Booking[]): Booking[] {
  const key = (b: Booking) => `${b.date}|${b.activityId}|${[...b.personIds].sort().join(',')}|${b.note || ''}`
  const sorted = [...bookings].sort((a, b) => key(a).localeCompare(key(b)) || a.start - b.start)
  const out: Booking[] = []
  for (const b of sorted) {
    const last = out[out.length - 1]
    if (last && key(last) === key(b) && last.end === b.start) {
      out[out.length - 1] = { ...last, end: b.end }
    } else {
      out.push(b)
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
}

export function updateBooking(plan: PlanV2, id: string, patch: Partial<Omit<Booking, 'id'>>): PlanV2 {
  const existing = plan.bookings.find(b => b.id === id)
  if (!existing) return plan
  const next = { ...existing, ...patch }
  if (next.end <= next.start || next.personIds.length === 0) return deleteBooking(plan, id)
  // Re-paint so the edited booking replaces anything it now overlaps.
  const without = { ...plan, bookings: plan.bookings.filter(b => b.id !== id) }
  return paintBooking(without, { date: next.date, personIds: next.personIds, activityId: next.activityId, start: next.start, end: next.end, note: next.note })
}

export function deleteBooking(plan: PlanV2, id: string): PlanV2 {
  if (!plan.bookings.some(b => b.id === id)) return plan
  return touch(plan, { bookings: plan.bookings.filter(b => b.id !== id) })
}

/** Remove one person from a booking (e.g. "Leo isn't going after all"), keeping it for the others. */
export function removePersonFromBooking(plan: PlanV2, id: string, personId: string): PlanV2 {
  const b = plan.bookings.find(x => x.id === id)
  if (!b) return plan
  if (b.personIds.length <= 1) return deleteBooking(plan, id)
  return touch(plan, { bookings: plan.bookings.map(x => (x.id === id ? { ...x, personIds: x.personIds.filter(p => p !== personId) } : x)) })
}

export function clearDays(plan: PlanV2, dates: string[], personIds: string[]): PlanV2 {
  const ds = new Set(dates)
  let p = plan
  for (const date of ds) p = clearRange(p, date, personIds, 0, 24 * 60)
  return p
}

// ---------------------------------------------------------------- people

export function addPerson(plan: PlanV2, name: string, age?: number): { plan: PlanV2; id: string } {
  const id = newId('p')
  const person: Person = { id, name: name.trim(), color: nextPersonColor(plan.people), ...(age != null && !isNaN(age) ? { age } : {}) }
  return { plan: touch(plan, { people: [...plan.people, person] }), id }
}

export function updatePerson(plan: PlanV2, id: string, patch: Partial<Omit<Person, 'id'>>): PlanV2 {
  return touch(plan, { people: plan.people.map(p => (p.id === id ? cleanPerson({ ...p, ...patch }) : p)) })
}

function cleanPerson(p: Person): Person {
  const out: Person = { id: p.id, name: p.name }
  if (p.age != null && !isNaN(p.age)) out.age = p.age
  if (p.day && p.day.end > p.day.start) out.day = p.day
  if (p.color) out.color = p.color
  return out
}

/**
 * Remove a person and their bookings. A plan always keeps at least one person.
 * Shared bookings stay for everyone else.
 */
export function removePerson(plan: PlanV2, id: string): PlanV2 {
  if (plan.people.length <= 1 || !plan.people.some(p => p.id === id)) return plan
  const bookings = plan.bookings
    .map(b => (b.personIds.includes(id) ? { ...b, personIds: b.personIds.filter(p => p !== id) } : b))
    .filter(b => b.personIds.length > 0)
  return touch(plan, { people: plan.people.filter(p => p.id !== id), bookings })
}

export function movePerson(plan: PlanV2, id: string, dir: -1 | 1): PlanV2 {
  const i = plan.people.findIndex(p => p.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= plan.people.length) return plan
  const people = [...plan.people]
  ;[people[i], people[j]] = [people[j], people[i]]
  return touch(plan, { people })
}

// ---------------------------------------------------------------- activities

export function addActivity(plan: PlanV2, input: { name: string; color?: string; price?: Price; kind?: Activity['kind'] }): { plan: PlanV2; id: string } {
  const id = newId('a')
  const used = new Set(plan.activities.map(a => a.color.toLowerCase()))
  const color = input.color || ACTIVITY_COLOURS.find(c => !used.has(c.toLowerCase())) || ACTIVITY_COLOURS[plan.activities.length % ACTIVITY_COLOURS.length]
  const activity: Activity = { id, name: input.name.trim(), color, kind: input.kind || 'care', price: input.price || { amount: 0, per: 'free' } }
  return { plan: touch(plan, { activities: [...plan.activities, activity] }), id }
}

export function updateActivity(plan: PlanV2, id: string, patch: Partial<Omit<Activity, 'id'>>): PlanV2 {
  return touch(plan, { activities: plan.activities.map(a => (a.id === id ? { ...a, ...patch, price: { ...(patch.price || a.price) } } : a)) })
}

/** Delete an activity and every booking that used it. */
export function deleteActivity(plan: PlanV2, id: string): PlanV2 {
  return touch(plan, {
    activities: plan.activities.filter(a => a.id !== id),
    bookings: plan.bookings.filter(b => b.activityId !== id),
  })
}

export function activityUsage(plan: PlanV2, id: string): number {
  return plan.bookings.filter(b => b.activityId === id).length
}

// ---------------------------------------------------------------- plan settings

export function setDay(plan: PlanV2, day: DayWindow): PlanV2 {
  if (day.end <= day.start) return plan
  return touch(plan, { day: { ...day } })
}

export function setDates(plan: PlanV2, startDate: string, endDate: string): PlanV2 {
  if (!startDate || !endDate || endDate < startDate) return plan
  // Bank holidays are refetched for the new range.
  return touch(plan, { startDate, endDate, locked: {} })
}

export function setLocked(plan: PlanV2, locked: Record<string, LockedDay>): PlanV2 {
  const same = JSON.stringify(locked) === JSON.stringify(plan.locked)
  return same ? plan : { ...plan, locked }
}

export function renamePlan(plan: PlanV2, name: string): PlanV2 {
  return touch(plan, { name: name.trim() })
}

export function updatePlan(plan: PlanV2, patch: Partial<Pick<PlanV2, 'includeWeekends' | 'region' | 'currency' | 'name' | 'savedName'>>): PlanV2 {
  const next = { ...patch }
  if (next.region && next.region !== plan.region) return touch(plan, { ...next, locked: {} })
  return touch(plan, next)
}
