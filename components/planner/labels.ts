import type { Activity } from '@/lib/plan/types'
import type { DayCoverage } from '@/lib/plan/coverage'
import { formatDuration, formatTime } from '@/lib/plan/time'

type T = (key: string, values?: Record<string, string | number>) => string

/** Spoken summary of one person's day, e.g. "Holiday camp 08:00 to 15:00, Uncovered 15:00 to 16:30, …". */
export function coverageLabel(cov: DayCoverage, acts: Map<string, Activity>, t: T): string {
  if (cov.locked) return t('bankHoliday')
  return cov.segments
    .map(s => `${s.activityId ? acts.get(s.activityId)?.name ?? '' : t('uncovered')} ${formatTime(s.start)} ${t('to')} ${formatTime(s.end)}`)
    .join(', ')
}

/** "Holiday camp 8–15 · Gap 15–16:30 · Grandma 16:30–18" */
export function coverageText(cov: DayCoverage, acts: Map<string, Activity>, t: T): string {
  if (cov.locked) return t('bankHoliday')
  const hm = (m: number) => (m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${m / 60}`)
  return cov.segments.map(s => `${s.activityId ? acts.get(s.activityId)?.name ?? '' : t('gap')} ${hm(s.start)}–${hm(s.end)}`).join(' · ')
}

export function gapText(minutes: number, t: T): string {
  return minutes > 0 ? t('gapDuration', { duration: formatDuration(minutes) }) : t('covered')
}
