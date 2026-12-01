/**
 * Browser storage for v2 plans.
 *
 * v2 uses its own keys, so the original v1 data stays untouched as a backup.
 * The first time v2 storage is opened, the current v1 plan and every named v1
 * save are converted and copied across.
 */
import type { CalendarState } from '../types'
import { toPlanV2 } from './migrate'
import type { PlanV2 } from './types'

export const KEYS = {
  current: 'covered.plan.current',
  savePrefix: 'covered.plan.save.',
  index: 'covered.plan.saves',
  migrated: 'covered.plan.migratedFromV1',
  v1Current: 'campCalendarState',
  v1SavePrefix: 'campCalendar_save_',
  v1Index: 'campCalendar_saves_index',
} as const

export interface SaveEntry {
  name: string
  timestamp: string
}

/** Minimal Storage interface so tests can pass an in-memory store. */
export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function browserStore(): KV | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

function readJSON<T>(store: KV, key: string): T | null {
  try {
    const raw = store.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJSON(store: KV, key: string, value: unknown): void {
  store.setItem(key, JSON.stringify(value))
}

/** Copy v1 data into v2 keys once. Safe to call on every page load. */
export function migrateStorage(store: KV | null = browserStore()): void {
  if (!store || store.getItem(KEYS.migrated)) return
  try {
    const current = readJSON<CalendarState>(store, KEYS.v1Current)
    if (current && !store.getItem(KEYS.current)) writeJSON(store, KEYS.current, toPlanV2(current))

    const v1Index = readJSON<SaveEntry[]>(store, KEYS.v1Index) || []
    const index = readJSON<SaveEntry[]>(store, KEYS.index) || []
    const names = new Set(index.map(e => e.name))
    for (const entry of v1Index) {
      if (names.has(entry.name)) continue
      const saved = readJSON<CalendarState>(store, KEYS.v1SavePrefix + entry.name)
      if (!saved) continue
      writeJSON(store, KEYS.savePrefix + entry.name, toPlanV2(saved))
      index.push(entry)
    }
    writeJSON(store, KEYS.index, index)
  } catch {
    /* a broken old save shouldn't stop the app loading */
  }
  store.setItem(KEYS.migrated, new Date().toISOString())
}

export function loadCurrent(store: KV | null = browserStore()): PlanV2 | null {
  if (!store) return null
  migrateStorage(store)
  const raw = readJSON<unknown>(store, KEYS.current)
  if (!raw) return null
  try {
    return toPlanV2(raw)
  } catch {
    return null
  }
}

export function saveCurrent(plan: PlanV2, store: KV | null = browserStore()): void {
  if (!store) return
  const { editKey: _drop, ...clean } = plan
  writeJSON(store, KEYS.current, clean)
}

export function clearCurrent(store: KV | null = browserStore()): void {
  store?.removeItem(KEYS.current)
}

export function listSaves(store: KV | null = browserStore()): SaveEntry[] {
  if (!store) return []
  migrateStorage(store)
  return (readJSON<SaveEntry[]>(store, KEYS.index) || []).sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

export function loadSave(name: string, store: KV | null = browserStore()): PlanV2 | null {
  if (!store) return null
  migrateStorage(store)
  const raw = readJSON<unknown>(store, KEYS.savePrefix + name)
  if (!raw) return null
  try {
    return toPlanV2(raw)
  } catch {
    return null
  }
}

export function writeSave(name: string, plan: PlanV2, store: KV | null = browserStore()): void {
  if (!store) return
  const { editKey: _drop, ...clean } = plan
  writeJSON(store, KEYS.savePrefix + name, { ...clean, savedName: name })
  const index = (readJSON<SaveEntry[]>(store, KEYS.index) || []).filter(e => e.name !== name)
  index.push({ name, timestamp: new Date().toISOString() })
  writeJSON(store, KEYS.index, index)
}

export function deleteSave(name: string, store: KV | null = browserStore()): void {
  if (!store) return
  store.removeItem(KEYS.savePrefix + name)
  writeJSON(store, KEYS.index, (readJSON<SaveEntry[]>(store, KEYS.index) || []).filter(e => e.name !== name))
}

/** Remembered UI preference: which people are shown on the board. Per plan, per browser. */
export function loadHiddenPeople(planKey: string, store: KV | null = browserStore()): string[] {
  if (!store) return []
  return readJSON<string[]>(store, 'covered.hidden.' + planKey) || []
}

export function saveHiddenPeople(planKey: string, ids: string[], store: KV | null = browserStore()): void {
  if (!store) return
  try {
    writeJSON(store, 'covered.hidden.' + planKey, ids)
  } catch { /* storage full or blocked: not important */ }
}
