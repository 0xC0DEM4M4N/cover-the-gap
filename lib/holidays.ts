import type { CalendarEvent } from './types'

export function detectCountry(): string {
  if (typeof navigator === 'undefined') return 'GB-ENG-WLS'
  const lang = navigator.language || navigator.languages?.[0] || 'en-GB'
  const parts = lang.split('-')
  if (parts.length >= 2) {
    const code = parts[1].toUpperCase()
    const valid = ['GB', 'FR', 'DE', 'IT', 'ES', 'IE', 'NL', 'BE', 'CH', 'AT', 'PT', 'DK', 'SE', 'NO', 'FI', 'PL', 'US', 'CA', 'AU', 'NZ']
    if (valid.includes(code)) return code
  }
  const map: Record<string, string> = {
    en: 'GB-ENG-WLS', fr: 'FR', de: 'DE', it: 'IT', es: 'ES',
    nl: 'NL', pt: 'PT', pl: 'PL', sv: 'SE', da: 'DK', no: 'NO', fi: 'FI',
  }
  return map[parts[0]] || 'GB-ENG-WLS'
}

function getYearsInRange(startStr: string, endStr: string): number[] {
  const years = new Set<number>()
  const start = new Date(startStr + 'T12:00:00')
  const end = new Date(endStr + 'T12:00:00')
  let cur = new Date(start)
  while (cur <= end) {
    years.add(cur.getFullYear())
    cur.setFullYear(cur.getFullYear() + 1)
    cur = new Date(cur.getFullYear(), 0, 1)
  }
  years.add(start.getFullYear() - 1)
  years.add(end.getFullYear() + 1)
  return [...years].filter(Boolean).sort((a, b) => a - b)
}

interface NagerHoliday {
  date: string
  localName: string
  counties?: string[]
}

export async function loadHolidays(
  countryCode: string,
  startDate: string,
  endDate: string
): Promise<Record<string, CalendarEvent> | undefined> {
  const raw = countryCode === 'auto' ? detectCountry() : countryCode
  if (!raw || raw === 'auto') return
  const parts = raw.split('-')
  const code = parts[0]
  let subdivisions = parts.length > 1 ? parts.slice(1) : null
  if (code === 'GB' && !subdivisions) subdivisions = ['ENG', 'WLS']
  const years = getYearsInRange(startDate, endDate)
  const holidays: Record<string, CalendarEvent> = {}

  for (const year of years) {
    try {
      const resp = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`)
      if (resp.ok) {
        const data: NagerHoliday[] = await resp.json()
        data.forEach(h => {
          if (subdivisions && h.counties && !subdivisions.some(s => h.counties!.includes(code + '-' + s))) return
          if (h.date < startDate || h.date > endDate) return
          holidays[h.date] = { type: 'locked', label: h.localName, subtype: 'bank' }
        })
      }
    } catch { /* ignore */ }
  }
  return holidays
}
