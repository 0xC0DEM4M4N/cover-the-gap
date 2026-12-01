export interface Category {
  id: string
  name: string
  color: string
  cost: number
}

export interface LockedEvent {
  type: 'locked'
  label: string
  subtype: 'bank'
}

export interface FullDayEvent {
  type: 'fullDay'
  categoryId: string
}

export interface SplitEvent {
  type: 'split'
  morningId?: string
  afternoonId?: string
}

export type CalendarEvent = LockedEvent | FullDayEvent | SplitEvent

export interface CalendarState {
  customerName: string
  startDate: string
  endDate: string
  includeWeekends: boolean
  categories: Category[]
  holidaysCountry: string
  /** ISO 4217 code. Optional for older plans: they fall back to the language's usual currency. */
  currency?: string
  savedName: string
  events: Record<string, CalendarEvent>
  lastUpdated?: string
  editKey?: string
}

export const HOLIDAY_COUNTRIES: Record<string, string> = {
  auto: 'Auto detect',
  'GB-ENG-WLS': 'England & Wales',
  'GB-SCT': 'Scotland',
  FR: 'France',
  DE: 'Germany',
  IT: 'Italy',
  ES: 'Spain',
  IE: 'Ireland',
  NL: 'Netherlands',
  BE: 'Belgium',
  CH: 'Switzerland',
  AT: 'Austria',
  PT: 'Portugal',
  DK: 'Denmark',
  SE: 'Sweden',
  NO: 'Norway',
  FI: 'Finland',
  PL: 'Poland',
  US: 'United States',
  CA: 'Canada',
  AU: 'Australia',
  NZ: 'New Zealand',
}

export const BUILT_IN_CATEGORY_IDS = new Set(['cat_sch', 'cat_bank'])

/** Next summer holiday window: the coming 20 July – 31 August (this year's if it hasn't started yet). */
function defaultDates(today = new Date()): { startDate: string; endDate: string } {
  const year = today.getMonth() > 6 || (today.getMonth() === 6 && today.getDate() > 20) ? today.getFullYear() + 1 : today.getFullYear()
  return { startDate: `${year}-07-20`, endDate: `${year}-08-31` }
}

export function createDefaultState(): CalendarState {
  return {
    customerName: '',
    ...defaultDates(),
    includeWeekends: false,
    categories: [
      { id: 'cat_sch', name: 'School', color: '#87CEEB', cost: 0 },
      { id: 'cat_bank', name: 'Bank Holiday', color: '#D85A30', cost: 0 },
      { id: 'cat_camp', name: 'Holiday camp', color: '#2B5FD9', cost: 0 },
      { id: 'cat_gran', name: 'Grandparents', color: '#7C4DDB', cost: 0 },
      { id: 'cat_parent', name: 'Parent off work', color: '#B07A12', cost: 0 },
      { id: 'cat_hol', name: 'Family holiday', color: '#0B7C8C', cost: 0 },
    ],
    holidaysCountry: 'auto',
    savedName: '',
    events: {},
  }
}

/** @deprecated use createDefaultState() so dates are always current */
export const DEFAULT_STATE: CalendarState = createDefaultState()

export const CURRENCIES: Record<string, string> = {
  GBP: '£', EUR: '€', USD: '$', CAD: '$', AUD: '$', NZD: '$', CHF: 'CHF ', SEK: 'kr ', NOK: 'kr ', DKK: 'kr ', PLN: 'zł ',
}

/** The plan's currency symbol; older plans without one follow the language. */
export function currencySymbol(state: Pick<CalendarState, 'currency'>, locale: string): string {
  if (state.currency && CURRENCIES[state.currency]) return CURRENCIES[state.currency]
  return locale === 'fr' ? '€' : '£'
}

export interface SelectedEvent {
  fullDay: string | null
  morning: string | null
  afternoon: string | null
}

export type Theme = 'light' | 'dark'
