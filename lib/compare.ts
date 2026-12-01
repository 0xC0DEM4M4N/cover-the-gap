import type { CalendarState, CalendarEvent, Category } from './types'
import { formatDate } from './state'

const GAP_CATEGORY_ID = 'cmp_gap'

export interface CompareOptions {
  showActivityOverlaps: boolean
  showGapOverlaps: boolean
}

export interface OverlapItem {
  date: string
  type: 'activity' | 'gap'
  section: 'morning' | 'afternoon' | 'fullDay'
  name: string
}

export interface CompareResult {
  state: CalendarState
  hasOverlap: boolean
  overlapStart: string
  overlapEnd: string
  overlaps: OverlapItem[]
  message?: string
}

interface SlotNames {
  morning: string | null
  afternoon: string | null
}

function dateFromStr(dateStr: string): Date {
  return new Date(dateStr + 'T12:00:00')
}

function strFromDate(date: Date): string {
  return formatDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

function maxDate(a: string, b: string): string {
  return a >= b ? a : b
}

function minDate(a: string, b: string): string {
  return a <= b ? a : b
}

function getCategoryName(state: CalendarState, categoryId?: string): string | null {
  if (!categoryId) return null
  const cat = state.categories.find(c => c.id === categoryId)
  return cat ? cat.name.trim() : null
}

function isBankHoliday(state: CalendarState, dateStr: string): boolean {
  const event = state.events[dateStr]
  return event?.type === 'locked' && event.subtype === 'bank'
}

function expandToSlots(state: CalendarState, dateStr: string): SlotNames {
  const event = state.events[dateStr]
  if (!event) return { morning: null, afternoon: null }
  if (event.type === 'locked') return { morning: null, afternoon: null }
  if (event.type === 'fullDay') {
    const name = getCategoryName(state, event.categoryId)
    return { morning: name, afternoon: name }
  }
  return {
    morning: getCategoryName(state, event.morningId),
    afternoon: getCategoryName(state, event.afternoonId),
  }
}

function generateColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash % 360)
  return `hsl(${hue}, 65%, 45%)`
}

export function compareBoards(
  a: CalendarState,
  b: CalendarState,
  options: CompareOptions
): CompareResult {
  const overlapStart = maxDate(a.startDate, b.startDate)
  const overlapEnd = minDate(a.endDate, b.endDate)

  if (overlapStart > overlapEnd) {
    return {
      state: emptyState(),
      hasOverlap: false,
      overlapStart,
      overlapEnd,
      overlaps: [],
      message: 'noOverlap',
    }
  }

  const activityCategories = new Map<string, Category>()
  const events: Record<string, CalendarEvent> = {}
  const overlaps: OverlapItem[] = []

  const start = dateFromStr(overlapStart)
  const end = dateFromStr(overlapEnd)
  const cur = new Date(start)

  while (cur <= end) {
    const dateStr = strFromDate(cur)

    // Bank holidays are ignored entirely.
    if (isBankHoliday(a, dateStr) || isBankHoliday(b, dateStr)) {
      cur.setDate(cur.getDate() + 1)
      continue
    }

    const slotsA = expandToSlots(a, dateStr)
    const slotsB = expandToSlots(b, dateStr)

    let morningId: string | undefined
    let afternoonId: string | undefined

    // Morning slot
    const morningOverlap = slotsA.morning && slotsA.morning === slotsB.morning
    const morningGap = !slotsA.morning && !slotsB.morning

    if (morningOverlap && options.showActivityOverlaps) {
      const name = slotsA.morning!
      const cat = getOrCreateCategory(activityCategories, name)
      morningId = cat.id
      overlaps.push({ date: dateStr, type: 'activity', section: 'morning', name })
    } else if (morningGap && options.showGapOverlaps) {
      morningId = GAP_CATEGORY_ID
      overlaps.push({ date: dateStr, type: 'gap', section: 'morning', name: 'Gap' })
    }

    // Afternoon slot
    const afternoonOverlap = slotsA.afternoon && slotsA.afternoon === slotsB.afternoon
    const afternoonGap = !slotsA.afternoon && !slotsB.afternoon

    if (afternoonOverlap && options.showActivityOverlaps) {
      const name = slotsA.afternoon!
      const cat = getOrCreateCategory(activityCategories, name)
      afternoonId = cat.id
      overlaps.push({ date: dateStr, type: 'activity', section: 'afternoon', name })
    } else if (afternoonGap && options.showGapOverlaps) {
      afternoonId = GAP_CATEGORY_ID
      overlaps.push({ date: dateStr, type: 'gap', section: 'afternoon', name: 'Gap' })
    }

    if (morningId && afternoonId && morningId === afternoonId) {
      events[dateStr] = { type: 'fullDay', categoryId: morningId }
      // Replace the two half-day entries with one full-day entry
      const idx = overlaps.findIndex(o => o.date === dateStr)
      if (idx !== -1) {
        overlaps.splice(idx, 2, {
          date: dateStr,
          type: morningId === GAP_CATEGORY_ID ? 'gap' : 'activity',
          section: 'fullDay',
          name: morningId === GAP_CATEGORY_ID ? 'Gap' : overlaps[idx].name,
        })
      }
    } else if (morningId || afternoonId) {
      events[dateStr] = { type: 'split', morningId, afternoonId }
    }

    cur.setDate(cur.getDate() + 1)
  }

  const categories: Category[] = Array.from(activityCategories.values())
  if (options.showGapOverlaps) {
    categories.push({ id: GAP_CATEGORY_ID, name: 'Gap', color: '#9CA3AF', cost: 0 })
  }

  const state: CalendarState = {
    customerName: 'Comparison',
    savedName: 'Comparison',
    startDate: overlapStart,
    endDate: overlapEnd,
    includeWeekends: a.includeWeekends || b.includeWeekends,
    categories,
    holidaysCountry: 'auto',
    events,
  }

  return {
    state,
    hasOverlap: true,
    overlapStart,
    overlapEnd,
    overlaps: overlaps.sort((a, b) => a.date.localeCompare(b.date) || sectionOrder(a.section) - sectionOrder(b.section)),
  }
}

function getOrCreateCategory(map: Map<string, Category>, name: string): Category {
  let cat = map.get(name)
  if (!cat) {
    cat = {
      id: 'cmp_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      name,
      color: generateColor(name),
      cost: 0,
    }
    map.set(name, cat)
  }
  return cat
}

function sectionOrder(section: OverlapItem['section']): number {
  return { fullDay: 0, morning: 1, afternoon: 2 }[section]
}

function emptyState(): CalendarState {
  return {
    customerName: '',
    savedName: '',
    startDate: '',
    endDate: '',
    includeWeekends: false,
    categories: [],
    holidaysCountry: 'auto',
    events: {},
  }
}
