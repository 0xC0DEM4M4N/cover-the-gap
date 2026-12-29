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
  /** Adults whose leave this uses up, e.g. "Dad off work", or a family holiday for both parents. */
  leaveFor?: string[]
  /** YYYY-MM-DD: the last day to book this. */
  bookBy?: string
  /** Ticked once it is booked, so its deadline stops nagging. */
  booked?: boolean
}

/** A parent or carer whose annual leave is being counted. */
export interface Adult {
  id: string
  name: string
  /** Days of leave they can use for this plan. Half days allowed. */
  allowance: number
}

/** A stretch of time someone is being asked to cover. */
export interface RequestSlot {
  date: string
  start: Minutes
  end: Minutes
  personIds: string[]
}

/**
 * A question sent to a helper ("can you do Tuesday, 3 till 4:30?"). Its keys
 * stay on the asker's own copy: they are removed before a plan is shared.
 */
export interface HelpRequest {
  /** The server's id for the encrypted question. */
  id: string
  key: string
  ownerToken: string
  helper: string
  slots: RequestSlot[]
  sentAt: string
  /** One answer per slot, in order, once the helper has replied. */
  answers?: ('yes' | 'no')[]
  message?: string
  answeredAt?: string
  /** Set when the accepted times were put in the plan. */
  addedAt?: string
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
  adults?: Adult[]
  requests?: HelpRequest[]
}

export const DEFAULT_DAY: DayWindow = { start: 8 * 60, end: 18 * 60 }
