'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { PlanV2, Price } from '@/lib/plan/types'
import { formatDuration } from '@/lib/plan/time'
import { formatMoney } from '@/lib/plan/format'
import { Icon, Swatch, inputClass } from './ui'

export function priceLabel(price: Price, plan: PlanV2, locale: string, t: (k: string, v?: Record<string, string>) => string): string {
  if (price.per === 'free' || price.amount === 0) return t('free')
  return t(`pricePer.${price.per}`, { amount: formatMoney(price.amount, plan, locale) })
}

interface Props {
  plan: PlanV2
  /** Minutes booked per activity in the visible range ("used this week"). */
  minutesInView: Record<string, number>
  locale: string
  inDemo?: boolean
}

export default function ActivitiesPanel({ plan, minutesInView, locale, inDemo = false }: Props) {
  const t = useTranslations('planner')
  const [query, setQuery] = useState('')
  const [showMore, setShowMore] = useState(false)
  const q = query.trim().toLowerCase()
  const used = plan.activities.filter(a => minutesInView[a.id]).sort((a, b) => minutesInView[b.id] - minutesInView[a.id])
  const others = plan.activities.filter(a => !minutesInView[a.id])
  const found = q ? plan.activities.filter(a => a.name.toLowerCase().includes(q)) : []

  const row = (a: PlanV2['activities'][number], withHours: boolean) => (
    <li key={a.id} className="flex items-center gap-2.5 text-sm">
      <Swatch color={a.color} />
      <span className="min-w-0 flex-1 truncate">{a.name}</span>
      <span className="text-[13px] text-pl-muted">{withHours ? `${formatDuration(minutesInView[a.id])} · ` : ''}{priceLabel(a.price, plan, locale, t)}</span>
    </li>
  )

  return (
    <section className="pl-card p-5" aria-labelledby="activities-title">
      <div className="flex items-center justify-between">
        <h2 id="activities-title" className="m-0 text-[15px] font-bold">{t('activities')} <span className="font-medium text-pl-muted">· {plan.activities.length}</span></h2>
        {!inDemo && <Link href={`/${locale}/settings#activities`} className="flex min-h-[36px] items-center px-2 text-sm font-semibold text-pl-accent">{t('manage')}</Link>}
      </div>
      {plan.activities.length > 6 && (
        <label className="mt-2.5 block">
          <span className="sr-only">{t('findActivity')}</span>
          <input type="search" placeholder={t('findActivity')} value={query} onChange={e => setQuery(e.target.value)} className={`${inputClass} min-h-[40px] bg-pl-subtle text-sm`} />
        </label>
      )}
      {q ? (
        <>
          <ul className="m-0 mt-3 flex max-h-[260px] list-none flex-col gap-2.5 overflow-y-auto p-0">{found.map(a => row(a, !!minutesInView[a.id]))}</ul>
          {!found.length && <p className="mb-0 mt-3 text-sm text-pl-muted">{t('noActivityMatch')}</p>}
        </>
      ) : (
        <>
          {used.length > 0 && (
            <>
              <h3 className="mb-0 mt-3.5 text-[11px] font-bold uppercase tracking-wider text-pl-muted">{t('usedInView')}</h3>
              <ul className="m-0 mt-2 flex list-none flex-col gap-2.5 p-0">{used.map(a => row(a, true))}</ul>
            </>
          )}
          {others.length > 0 && (used.length === 0 ? (
            <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">{others.map(a => row(a, false))}</ul>
          ) : (
            <>
              <button type="button" onClick={() => setShowMore(!showMore)} aria-expanded={showMore}
                className="mt-3.5 flex min-h-[40px] w-full items-center justify-between rounded-[10px] bg-pl-subtle px-3 text-sm font-semibold">
                <span>{showMore ? t('hideUnused', { count: others.length }) : t('showUnused', { count: others.length })}</span>
                <Icon name={showMore ? 'chevronLeft' : 'chevronRight'} size={16} className={showMore ? 'rotate-90' : 'rotate-90'} />
              </button>
              {showMore && <ul className="m-0 mt-2.5 flex max-h-[220px] list-none flex-col gap-2.5 overflow-y-auto p-0 pr-1">{others.map(a => row(a, false))}</ul>}
            </>
          ))}
        </>
      )}
    </section>
  )
}
