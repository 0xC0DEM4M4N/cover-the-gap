import type { CalendarState } from './types'

const STATE_KEY = 'campCalendarState'
const SAVE_PREFIX = 'campCalendar_save_'
const SAVE_INDEX_KEY = 'campCalendar_saves_index'

interface SaveIndexEntry {
  name: string
  timestamp: string
}

export function saveStateToLS(state: CalendarState): void {
  state.lastUpdated = new Date().toISOString()
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
}

export function loadStateFromLS(): CalendarState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return null
}

export function getSavesIndex(): SaveIndexEntry[] {
  try {
    return JSON.parse(localStorage.getItem(SAVE_INDEX_KEY) || '[]')
  } catch {
    return []
  }
}

export function putSavesIndex(index: SaveIndexEntry[]): void {
  localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(index))
}

export function saveNamedCalendar(name: string, state: CalendarState): void {
  const key = SAVE_PREFIX + name
  localStorage.setItem(key, JSON.stringify(state))
  const index = getSavesIndex().filter(s => s.name !== name)
  index.push({ name, timestamp: new Date().toISOString() })
  putSavesIndex(index)
}

export function loadNamedCalendar(name: string): CalendarState | null {
  const key = SAVE_PREFIX + name
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return null
}

export function deleteNamedCalendar(name: string): void {
  const key = SAVE_PREFIX + name
  localStorage.removeItem(key)
  const index = getSavesIndex().filter(s => s.name !== name)
  putSavesIndex(index)
}

export function migrateState(state: CalendarState): void {
  Object.keys(state.events).forEach(date => {
    const evt = state.events[date] as any
    if (evt.type === 'locked' && evt.subtype === 'school') {
      delete state.events[date]
      return
    }
    if (evt.type === 'split' && evt.eveningId) {
      evt.afternoonId = evt.eveningId
      delete evt.eveningId
    }
  })
  if (state.holidaysCountry === 'GB') {
    state.holidaysCountry = 'GB-ENG-WLS'
  }
}

export function deleteCurrentCalendar(): void {
  localStorage.removeItem(STATE_KEY)
}

export function cleanupEvents(state: CalendarState): void {
  const validIds = new Set(state.categories.map(c => c.id))
  Object.keys(state.events).forEach(dateStr => {
    const e = state.events[dateStr]
    if (e.type === 'locked') return
    if (e.type === 'fullDay' && !validIds.has(e.categoryId)) {
      delete state.events[dateStr]
    } else if (e.type === 'split') {
      if ((e.morningId && !validIds.has(e.morningId)) || (e.afternoonId && !validIds.has(e.afternoonId))) {
        delete state.events[dateStr]
      }
      if (!e.morningId && !e.afternoonId) {
        delete state.events[dateStr]
      }
    }
  })
}

export function generateId(): string {
  return 'cat_' + Math.random().toString(36).substring(2, 9)
}

export function generateEditKey(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
}

export function formatDateRange(startDate: string, endDate: string, locale = 'en-GB'): string {
  const start = new Date(startDate + 'T12:00:00')
  const end = new Date(endDate + 'T12:00:00')
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return ''
  const longOpts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }
  const startStr = start.toLocaleDateString(locale, longOpts)
  const endStr = end.toLocaleDateString(locale, { ...longOpts, year: 'numeric' })
  return `${startStr} \u2013 ${endStr}`
}

export function formatDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getContrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const rs = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4)
  const gs = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4)
  const bs = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4)
  const lum = 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
  return lum > 0.5 ? '#2c2c2a' : 'white'
}

export function encodeData(data: unknown): string {
  return btoa(encodeURIComponent(JSON.stringify(data)))
}

export function decodeData(str: string): unknown {
  return JSON.parse(decodeURIComponent(atob(str)))
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export function hexToBytes(hex: string): Uint8Array {
  return new Uint8Array(hex.match(/.{1,2}/g)!.map(b => parseInt(b, 16)))
}

export async function encryptData(data: unknown): Promise<{ ciphertext: string; iv: string; key: string }> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(JSON.stringify(data))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  const exportedKey = await crypto.subtle.exportKey('raw', key)
  return {
    ciphertext: bytesToHex(new Uint8Array(encrypted)),
    iv: bytesToHex(iv),
    key: bytesToHex(new Uint8Array(exportedKey)),
  }
}

export async function decryptData(ciphertext: string, iv: string, key: string): Promise<unknown> {
  const k = await crypto.subtle.importKey('raw', hexToBytes(key) as any, { name: 'AES-GCM' }, false, ['decrypt'])
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexToBytes(iv) as any }, k, hexToBytes(ciphertext) as any)
  return JSON.parse(new TextDecoder().decode(decrypted))
}
