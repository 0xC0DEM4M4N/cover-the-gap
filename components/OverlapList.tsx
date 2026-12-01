'use client'

import type { OverlapItem } from '@/lib/compare'

interface OverlapListProps {
  overlaps: OverlapItem[]
  locale: string
  sectionLabels: {
    fullDay: string
    morning: string
    afternoon: string
  }
  emptyMessage: string
  matchTitle?: string
  gapTitle?: string
}

export default function OverlapList({
  overlaps,
  locale,
  sectionLabels,
  emptyMessage,
  matchTitle = 'Matching activities',
  gapTitle = 'Matching gaps',
}: OverlapListProps) {
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T12:00:00')
    return d.toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }

  const sectionLabel = (section: OverlapItem['section']) => {
    return sectionLabels[section] || section
  }

  const sectionOrder = (section: OverlapItem['section']) => {
    if (section === 'fullDay') return 0
    if (section === 'morning') return 1
    return 2
  }

  const groupActivities = () => {
    const filtered = overlaps.filter(o => o.type === 'activity')
    const map = new Map<string, OverlapItem[]>()
    filtered.forEach(item => {
      const key = item.name
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(item)
    })
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }

  const groupGaps = () => {
    const filtered = overlaps.filter(o => o.type === 'gap')
    const map = new Map<OverlapItem['section'], OverlapItem[]>()
    filtered.forEach(item => {
      if (!map.has(item.section)) map.set(item.section, [])
      map.get(item.section)!.push(item)
    })
    return Array.from(map.entries()).sort(
      (a, b) => sectionOrder(a[0]) - sectionOrder(b[0])
    )
  }

  const activityGroups = groupActivities()
  const gapGroups = groupGaps()

  if (overlaps.length === 0) {
    return (
      <div className="text-center py-12 text-sm text-muted dark:text-muted-dark">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {activityGroups.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-primary dark:text-primary-dark mb-3 flex items-center gap-2">
            <span className="inline-block w-4 h-4 rounded border-2 border-teal-600 dark:border-teal-400" />
            {matchTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activityGroups.map(([name, items]) => (
              <div
                key={name}
                className="bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl p-4"
              >
                <div className="font-medium text-primary dark:text-primary-dark mb-2">{name}</div>
                <ul className="space-y-1.5">
                  {items.map((item, idx) => (
                    <li key={idx} className="text-sm text-muted dark:text-muted-dark flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                      {formatDate(item.date)} — {sectionLabel(item.section)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {gapGroups.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-primary dark:text-primary-dark mb-3 flex items-center gap-2">
            <span className="inline-block w-4 h-4 rounded border-2 border-dashed border-teal-600 dark:border-teal-400" />
            {gapTitle}
          </h3>
          <div className="bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl overflow-hidden">
            <ul className="divide-y divide-border dark:divide-border-dark">
              {gapGroups
                .flatMap(([, items]) => items)
                .sort((a, b) => a.date.localeCompare(b.date) || sectionOrder(a.section) - sectionOrder(b.section))
                .map((item, idx) => (
                  <li
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-primary dark:text-primary-dark font-medium">{formatDate(item.date)}</span>
                    <span className="text-muted dark:text-muted-dark">{sectionLabel(item.section)}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
