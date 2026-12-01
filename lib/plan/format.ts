import type { PlanV2 } from './types'

export function intlLocale(locale: string): string {
  return locale === 'fr' ? 'fr-FR' : 'en-GB'
}

export function planCurrencyCode(plan: Pick<PlanV2, 'currency'>, locale: string): string {
  return plan.currency || (locale === 'fr' ? 'EUR' : 'GBP')
}

/** £336, £1,486, £38.50 – no pennies when the amount is whole. */
export function formatMoney(amount: number, plan: Pick<PlanV2, 'currency'>, locale: string): string {
  const whole = Math.abs(amount % 1) < 0.005
  try {
    return new Intl.NumberFormat(intlLocale(locale), {
      style: 'currency',
      currency: planCurrencyCode(plan, locale),
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(amount)
  } catch {
    return amount.toFixed(whole ? 0 : 2)
  }
}

export function toDate(iso: string): Date {
  return new Date(iso + 'T12:00:00')
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(iso: string, n: number): string {
  const d = toDate(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Monday of the week containing `iso`. */
export function weekStart(iso: string): string {
  const d = toDate(iso)
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return toISO(d)
}

export function monthStart(iso: string): string {
  return iso.slice(0, 8) + '01'
}

export function addMonths(iso: string, n: number): string {
  const d = toDate(monthStart(iso))
  d.setMonth(d.getMonth() + n)
  return toISO(d)
}

export function fmtDate(iso: string, locale: string, opts: Intl.DateTimeFormatOptions): string {
  return toDate(iso).toLocaleDateString(intlLocale(locale), opts)
}

/** "Mon 20" */
export function shortDay(iso: string, locale: string): string {
  return fmtDate(iso, locale, { weekday: 'short', day: 'numeric' })
}

/** "20 Jul – 30 Aug" */
export function rangeLabel(start: string, end: string, locale: string): string {
  const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  return `${fmtDate(start, locale, o)} – ${fmtDate(end, locale, o)}`
}

export function clampDate(iso: string, min: string, max: string): string {
  return iso < min ? min : iso > max ? max : iso
}
