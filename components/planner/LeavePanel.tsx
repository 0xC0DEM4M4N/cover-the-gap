'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { PlanV2 } from '@/lib/plan/types'
import { leaveTogether, leaveUse } from '@/lib/plan/leave'

/** Annual leave for each adult: days used, days left, and days off together. */
export default function LeavePanel({ plan, locale, canManage }: { plan: PlanV2; locale: string; canManage: boolean }) {
  const t = useTranslations('planner.leave')
  const pt = useTranslations('planner')
  const use = useMemo(() => leaveUse(plan), [plan])
  const together = useMemo(() => leaveTogether(plan).length, [plan])
  const settings = `/${locale}/settings#leave`
  if (!use.length && !canManage) return null

  return (
    <section className="pl-card p-5" aria-labelledby="leave-title">
      <div className="flex items-center justify-between">
        <h2 id="leave-title" className="m-0 text-[15px] font-bold">{t('title')}</h2>
        {canManage && use.length > 0 && <Link href={settings} className="flex min-h-[36px] items-center px-2 text-sm font-semibold text-pl-accent">{pt('manage')}</Link>}
      </div>
      {use.length === 0 ? (
        <>
          <p className="mb-0 mt-1.5 text-sm text-pl-muted">{t('empty')}</p>
          <Link href={settings} className="mt-3 inline-flex min-h-[44px] items-center rounded-[10px] border border-pl-field px-4 text-sm font-semibold text-pl-ink no-underline hover:bg-pl-subtle">{t('add')}</Link>
        </>
      ) : (
        <>
          <ul className="m-0 mt-3 flex list-none flex-col gap-4 p-0">
            {use.map(u => {
              const over = u.left < 0
              const share = u.adult.allowance ? Math.min(1, u.used / u.adult.allowance) : u.used ? 1 : 0
              return (
                <li key={u.adult.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{u.adult.name}</span>
                    <span className={`text-sm font-semibold ${over ? 'text-pl-gap' : 'text-pl-ok'}`}>{over ? t('over', { days: -u.left }) : t('left', { days: u.left })}</span>
                  </div>
                  <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-pl-subtle">
                    <div className={`h-full rounded-full ${over ? 'bg-pl-gap' : 'bg-pl-accent'}`} style={{ width: `${share * 100}%` }} />
                  </div>
                  <p className="m-0 mt-1 text-[13px] text-pl-muted">{t('used', { used: u.used, allowance: u.adult.allowance })}</p>
                </li>
              )
            })}
          </ul>
          {use.length > 1 && <p className="mb-0 mt-3 text-[13px] text-pl-muted">{t('together', { days: together })}</p>}
        </>
      )}
    </section>
  )
}
