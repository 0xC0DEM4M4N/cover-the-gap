import { loadHolidays } from '../holidays'
import type { LockedDay, PlanV2 } from './types'

/** Bank holidays for the plan's region and dates, as v2 locked days. */
export async function fetchLockedDays(plan: Pick<PlanV2, 'region' | 'startDate' | 'endDate'>): Promise<Record<string, LockedDay> | null> {
  const fetched = await loadHolidays(plan.region, plan.startDate, plan.endDate)
  if (!fetched) return null
  const out: Record<string, LockedDay> = {}
  for (const [date, evt] of Object.entries(fetched)) {
    if (evt.type === 'locked') out[date] = { kind: 'bank', label: evt.label || '' }
  }
  return out
}
