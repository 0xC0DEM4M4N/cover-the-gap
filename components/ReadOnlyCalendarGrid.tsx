'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { formatDate, getContrastColor } from '@/lib/state'
import { BUILT_IN_CATEGORY_IDS, currencySymbol } from '@/lib/types'
import type { CalendarState } from '@/lib/types'

interface ReadOnlyCalendarGridProps {
  state: CalendarState
  title?: string
  showPrice?: boolean
  compareMode?: boolean
}

const GAP_CATEGORY_ID = 'cmp_gap'

export default function ReadOnlyCalendarGrid({ state, title, showPrice = false, compareMode = false }: ReadOnlyCalendarGridProps) {
  const { locale } = useParams()
  const t = useTranslations('calendarGrid')
  const ct = useTranslations('calendar')
  const catT = useTranslations('categories')
  const currency = currencySymbol(state, String(locale))

  const catName = (cat: { id: string; name: string } | null) => cat ? (BUILT_IN_CATEGORY_IDS.has(cat.id) ? catT(cat.id) : cat.name) : ''

  const numCols = state.includeWeekends ? 7 : 5
  const dayNames = state.includeWeekends
    ? [t('mon'), t('tue'), t('wed'), t('thu'), t('fri'), t('sat'), t('sun')]
    : [t('mon'), t('tue'), t('wed'), t('thu'), t('fri')]

  const months = useMemo(() => {
    const start = new Date(state.startDate + 'T12:00:00')
    const end = new Date(state.endDate + 'T12:00:00')
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return {}

    const map: Record<string, Date[]> = {}
    const cur = new Date(start)
    while (cur <= end) {
      const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`
      if (!map[key]) map[key] = []
      map[key].push(new Date(cur))
      cur.setDate(cur.getDate() + 1)
    }
    return map
  }, [state.startDate, state.endDate])

  const getCategory = (id: string) => state.categories.find(c => c.id === id)

  const getCompareClass = (event?: CalendarState['events'][string]): string => {
    if (!compareMode || !event || event.type !== 'fullDay') return ''
    return event.categoryId === GAP_CATEGORY_ID ? 'compare-gap' : 'compare-match'
  }

  const CompareHalfOverlays = ({ event }: { event: CalendarState['events'][string] }) => {
    if (!compareMode || event?.type !== 'split') return null
    const morningClass = event.morningId === GAP_CATEGORY_ID ? 'gap' : event.morningId ? 'match' : ''
    const afternoonClass = event.afternoonId === GAP_CATEGORY_ID ? 'gap' : event.afternoonId ? 'match' : ''
    return (
      <>
        {morningClass && <div className={`compare-half morning ${morningClass}`} />}
        {afternoonClass && <div className={`compare-half afternoon ${afternoonClass}`} />}
      </>
    )
  }

  return (
    <div className="bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl p-4 w-full">
      {title && (
        <div className="text-base font-semibold text-primary dark:text-primary-dark mb-3 truncate">{title}</div>
      )}
      {Object.entries(months).map(([monthKey, days]) => {
        const [y, m] = monthKey.split('-').map(Number)
        const monthName = new Date(y, m - 1, 1).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric' })

        const visibleDays = state.includeWeekends
          ? days
          : days.filter(d => {
              const dow = d.getDay()
              return dow >= 1 && dow <= 5
            })
        if (visibleDays.length === 0) return null

        const firstDOW = visibleDays[0].getDay()
        const blanks = state.includeWeekends
          ? (firstDOW === 0 ? 6 : firstDOW - 1)
          : firstDOW - 1

        return (
          <div key={monthKey} className="mb-4 last:mb-0">
            <div className="text-sm font-medium text-primary dark:text-primary-dark mb-2">{monthName}</div>
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${numCols}, 1fr)` }}
            >
              {dayNames.map(name => (
                <div key={name} className="text-[10px] font-semibold text-muted dark:text-muted-dark text-center pb-1 uppercase tracking-wider">
                  {name}
                </div>
              ))}
              {Array.from({ length: blanks }).map((_, i) => (
                <div key={`blank-${i}`} className="day-cell blank" />
              ))}
              {visibleDays.map(d => {
                const dateStr = formatDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
                const event = state.events[dateStr]

                if (event?.type === 'split') {
                  const mCat = event.morningId ? getCategory(event.morningId) : null
                  const eCat = event.afternoonId ? getCategory(event.afternoonId) : null
                  if (mCat && eCat) {
                    const mContrast = getContrastColor(mCat.color)
                    const eContrast = getContrastColor(eCat.color)
                    return (
                      <div
                        key={dateStr}
                        className={`day-cell event-split ${getCompareClass(event)}`}
                        style={{ background: `linear-gradient(to bottom, ${mCat.color} 50%, ${eCat.color} 50%)` }}
                        title={`${catName(mCat)} / ${catName(eCat)}`}
                      >
                        <div className="half-label" style={{ color: mContrast }}>{catName(mCat)}</div>
                        <div className="day-date" style={{ color: mContrast }}>{d.getDate()}</div>
                        <div className="half-label" style={{ color: eContrast }}>{catName(eCat)}</div>
                        {showPrice && (mCat.cost > 0 || eCat.cost > 0) && (
                          <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex gap-1 text-[8px] font-bold opacity-80">
                            {mCat.cost > 0 && <span style={{ color: mContrast }}>{currency}{mCat.cost}</span>}
                            {eCat.cost > 0 && <span style={{ color: eContrast }}>{currency}{eCat.cost}</span>}
                          </div>
                        )}
                        <CompareHalfOverlays event={event} />
                      </div>
                    )
                  }
                  if (mCat) {
                    const contrast = getContrastColor(mCat.color)
                    return (
                      <div
                        key={dateStr}
                        className={`day-cell event-split ${getCompareClass(event)}`}
                        style={{ padding: 0 }}
                        title={catName(mCat)}
                      >
                        <div className="flex-1 w-full flex flex-col items-center justify-center" style={{ background: mCat.color }}>
                          <div className="text-[13px] font-semibold leading-tight" style={{ color: contrast }}>{d.getDate()}</div>
                          <div className="half-label" style={{ color: contrast, fontSize: 7 }}>{catName(mCat)}</div>
                        </div>
                        <div className="flex-1 w-full" />
                        <CompareHalfOverlays event={event} />
                      </div>
                    )
                  }
                  if (eCat) {
                    const contrast = getContrastColor(eCat.color)
                    return (
                      <div
                        key={dateStr}
                        className={`day-cell event-split ${getCompareClass(event)}`}
                        style={{ padding: 0 }}
                        title={catName(eCat)}
                      >
                        <div className="flex-1 w-full" />
                        <div className="flex-1 w-full flex flex-col items-center justify-center" style={{ background: eCat.color }}>
                          <div className="text-[13px] font-semibold leading-tight" style={{ color: contrast }}>{d.getDate()}</div>
                          <div className="half-label" style={{ color: contrast, fontSize: 7 }}>{catName(eCat)}</div>
                        </div>
                        <CompareHalfOverlays event={event} />
                      </div>
                    )
                  }
                }

                if (event?.type === 'locked') {
                  return (
                    <div
                      key={dateStr}
                      className={`day-cell locked ${event.subtype}`}
                      title={event.label || ct('bankHoliday')}
                    >
                      <div className="day-date">{d.getDate()}</div>
                      {event.label && <div className="event-label">{event.label}</div>}
                    </div>
                  )
                }

                if (event?.type === 'fullDay') {
                  const cat = getCategory(event.categoryId)
                  if (cat) {
                    const contrast = getContrastColor(cat.color)
                    return (
                      <div
                        key={dateStr}
                        className={`day-cell event-full ${getCompareClass(event)}`}
                        style={{ background: cat.color }}
                        title={catName(cat)}
                      >
                        <div className="day-date" style={{ color: contrast }}>{d.getDate()}</div>
                        <div className="event-label" style={{ color: contrast }}>{catName(cat)}</div>
                        {showPrice && cat.cost > 0 && (
                          <div className="absolute bottom-0.5 text-[9px] font-bold bg-white/20 px-1 rounded" style={{ color: contrast }}>{currency}{cat.cost}</div>
                        )}
                      </div>
                    )
                  }
                }

                return (
                  <div key={dateStr} className={`day-cell ${getCompareClass(event)}`}>
                    <div className="day-date">{d.getDate()}</div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
