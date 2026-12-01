/**
 * Plan format v2.
 *
 * v1 stored one record per date for a single child, with either a whole-day
 * activity or a morning/afternoon pair. v2 stores timed bookings per person
 * against a configurable day, so blocks can be drawn in proportion to the
 * hours they cover and every gap can be measured in minutes.
 */

export const PLAN_VERSION = 2 as const

/** Minutes since midnight, e.g. 8:30 → 510. */
export type Minutes = number

/** The part of the day that needs cover, e.g. 08:00–18:00. `end` is exclusive. */
export interface DayWindow {
  start: Minutes
  end: Minutes
}

export type PricePer = 'day' | 'session' | 'hour' | 'free'

export interface Price {
  amount: number
  /**
   * - `day`: charged once per person per day the activity is used, however many blocks.
   * - `session`: charged once per booking (v1 behaviour: a morning and an afternoon are two sessions).
   * - `hour`: charged per hour booked, pro rata.
   * - `free`: never charged.
   */
  per: PricePer
}

/**
 * `care` is anything that covers a child (camp, grandparents, a parent off work…).
 * `school` also covers the time, but whole school days don't count as days that need planning.
 */
export type ActivityKind = 'care' | 'school'

export interface Activity {
  id: string
  name: string
  color: string
  price: Price
  kind: ActivityKind
}

export interface Person {
  id: string
  /** Empty for plans migrated from v1; the UI shows a translated "Child 1". */
  name: string
  age?: number
  /** Overrides the plan's day for this person, e.g. a younger child who needs cover until 17:30. */
  day?: DayWindow
  /** The child's colour (hex). Missing on older plans; the UI then picks one by position. */
  color?: string
}

export interface Booking {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** One booking can cover several children (siblings at the same camp). */
  personIds: string[]
  activityId: string
  start: Minutes
  end: Minutes
  note?: string
}

export interface LockedDay {
  kind: 'bank'
  label: string
}

export interface PlanV2 {
  version: typeof PLAN_VERSION
  name: string
  startDate: string
  endDate: string
  includeWeekends: boolean
  day: DayWindow
  people: Person[]
  activities: Activity[]
  bookings: Booking[]
  /** Dates that need no cover (bank holidays), keyed by YYYY-MM-DD. */
  locked: Record<string, LockedDay>
  /** Bank-holiday region, same codes as v1 `holidaysCountry`. */
  region: string
  /** ISO 4217 code. Missing means "follow the language", as in v1. */
  currency?: string
  savedName: string
  lastUpdated?: string
  editKey?: string
}

export const DEFAULT_DAY: DayWindow = { start: 8 * 60, end: 18 * 60 }
