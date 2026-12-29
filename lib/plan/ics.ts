/** Calendar files (.ics) that phones, Google, Apple and Outlook can open. Made in the browser. */
import type { Activity, Minutes, PlanV2 } from './types'
import { planDates } from './coverage'
import { gapSlots } from './requests'

export type Alert = 'none' | 'hour' | 'evening'

export interface CalEvent {
  uid: string
  title: string
  date: string
  /** Leave both out for an all-day event. */
  start?: Minutes
  end?: Minutes
  description?: string
  /** Minutes before (positive) or after (negative) the start of the event. */
  alerts?: number[]
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, m => '\\' + m)

/** Lines may be 75 bytes at most; longer ones continue on the next line after a space. */
function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let cur = '', size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > (parts.length ? 74 : 75)) { parts.push(cur); cur = ''; size = 0 }
    cur += ch
    size += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

function nextDay(date: string): string {
  const d = new Date(date + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const day = (date: string) => date.replace(/-/g, '')
/** Local time with no zone, so 3 o'clock stays 3 o'clock on the phone. */
const stamp = (date: string, m: Minutes): string =>
  m >= 1440 ? stamp(nextDay(date), m - 1440) : `${day(date)}T${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00`

export function buildIcs(events: CalEvent[], calendarName: string, now = new Date()): string {
  const made = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Covered//Holiday planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(calendarName)}`]
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}@covered`, `DTSTAMP:${made}`)
    if (e.start != null && e.end != null) lines.push(`DTSTART:${stamp(e.date, e.start)}`, `DTEND:${stamp(e.date, e.end)}`)
    else lines.push(`DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(nextDay(e.date))}`, 'TRANSP:TRANSPARENT')
    lines.push(`SUMMARY:${esc(e.title)}`)
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`)
    for (const m of e.alerts || []) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${m < 0 ? '' : '-'}PT${Math.abs(m)}M`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

const EVENING = 19 * 60
export function alertsFor(alert: Alert, start: Minutes): number[] {
  if (alert === 'hour') return [60]
  if (alert === 'evening') return [start + 1440 - EVENING] // 7pm the day before
  return []
}

export interface PlanCalendarOptions {
  personIds: string[]
  includeGaps: boolean
  alert: Alert
  nameOf: (personId: string) => string
  gapTitle: (names: string) => string
}

/** One event per booking the chosen children have, plus the gaps if wanted. School days are left out. */
export function planEvents(plan: PlanV2, o: PlanCalendarOptions): CalEvent[] {
  const shown = new Set(planDates(plan).filter(d => !plan.locked[d]))
  const acts = new Map(plan.activities.map(a => [a.id, a]))
  const events: CalEvent[] = []
  for (const b of plan.bookings) {
    const a = acts.get(b.activityId)
    const who = b.personIds.filter(p => o.personIds.includes(p))
    if (!a || a.kind === 'school' || !who.length || !shown.has(b.date)) continue
    events.push({ uid: b.id, title: `${a.name} (${who.map(o.nameOf).join(', ')})`, date: b.date, start: b.start, end: b.end, description: b.note, alerts: alertsFor(o.alert, b.start) })
  }
  if (o.includeGaps) {
    for (const s of gapSlots(plan)) {
      const who = s.personIds.filter(p => o.personIds.includes(p))
      if (who.length) events.push({ uid: `gap-${s.date}-${s.start}-${who.join('-')}`, title: o.gapTitle(who.map(o.nameOf).join(', ')), date: s.date, start: s.start, end: s.end, alerts: alertsFor(o.alert, s.start) })
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 0) - (b.start ?? 0))
}

/** All-day event on the last day to book, with alerts at 9am a week before, the day before and on the day. */
export function deadlineEvent(activity: Activity, title: string): CalEvent {
  return { uid: `book-${activity.id}`, title, date: activity.bookBy!, alerts: [7 * 1440 - 540, 1440 - 540, -540] }
}

/** Activities with a deadline that aren't booked yet, soonest first. */
export function deadlines(plan: PlanV2): Activity[] {
  return plan.activities.filter(a => a.bookBy && !a.booked).sort((a, b) => a.bookBy!.localeCompare(b.bookBy!))
}

export function downloadIcs(ics: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Phones can take a moment to pick the file up.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
