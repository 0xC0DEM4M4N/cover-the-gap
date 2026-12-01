import type { Minutes } from './types'

/** "08:30" → 510. Returns null for anything that isn't a valid HH:MM between 00:00 and 24:00. */
export function parseTime(value: string): Minutes | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!m) return null
  const h = Number(m[1]), min = Number(m[2])
  if (min > 59 || h > 24 || (h === 24 && min > 0)) return null
  return h * 60 + min
}

/** 510 → "08:30". */
export function formatTime(minutes: Minutes): string {
  const h = Math.floor(minutes / 60), m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** 330 → "5 h 30 m"; 60 → "1 h"; 45 → "45 m"; 0 → "0 m". Units are left untranslated on purpose (h/m read the same in EN and FR). */
export function formatDuration(minutes: Minutes): string {
  const h = Math.floor(minutes / 60), m = Math.round(minutes % 60)
  if (!h) return `${m} m`
  return m ? `${h} h ${m} m` : `${h} h`
}

/** Every date from start to end inclusive as YYYY-MM-DD, using local noon to dodge DST edges. */
export function datesBetween(startDate: string, endDate: string): string[] {
  const out: string[] = []
  const cur = new Date(startDate + 'T12:00:00')
  const end = new Date(endDate + 'T12:00:00')
  if (isNaN(cur.getTime()) || isNaN(end.getTime())) return out
  while (cur <= end) {
    out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`)
    cur.setDate(cur.getDate() + 1)
  }
  return out
}

export function isWeekend(date: string): boolean {
  const d = new Date(date + 'T12:00:00').getDay()
  return d === 0 || d === 6
}
