'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { Activity, PlanV2 } from '@/lib/plan/types'
import { updateActivity } from '@/lib/plan/edit'
import { buildIcs, deadlineEvent, deadlines, downloadIcs } from '@/lib/plan/ics'
import { fmtDate, toDate, toISO } from '@/lib/plan/format'
import { usePlan } from './PlanProvider'
import { Button, Icon } from './ui'

interface Props {
  plan: PlanV2
  locale: string
  /** Show links to settings (not on shared or example plans). */
  canManage: boolean
  canTick: boolean
  onCalendar: () => void
}

/** What still has to be booked and by when, and the way to get the plan onto a phone. */
export default function RemindersPanel({ plan, locale, canManage, canTick, onCalendar }: Props) {
  const t = useTranslations('planner.reminders')
  const { update } = usePlan()
  const list = deadlines(plan)
  // Set after loading: the example page is built ahead of time, on another day.
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => setToday(toISO(new Date())), [])

  const left = (a: Activity) => Math.round((toDate(a.bookBy!).getTime() - toDate(today!).getTime()) / 86_400_000)
  const remind = (a: Activity) => {
    const title = t('eventTitle', { activity: a.name })
    downloadIcs(buildIcs([deadlineEvent(a, title)], title), `${t('fileRemind')}.ics`)
  }

  return (
    <section className="pl-card p-5" aria-labelledby="reminders-title">
      <h2 id="reminders-title" className="m-0 text-[15px] font-bold">{t('title')}</h2>
      {list.length === 0 ? (
        <p className="mb-0 mt-1.5 text-sm text-pl-muted">{t('empty')} {canManage && <Link href={`/${locale}/settings#activities`} className="font-semibold text-pl-accent">{t('setDate')}</Link>}</p>
      ) : (
        <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
          {list.map(a => {
            const n = today ? left(a) : null
            return (
              <li key={a.id} className={`rounded-xl p-3 ${n != null && n <= 7 ? 'bg-pl-gapbg' : 'bg-pl-subtle'}`}>
                <p className="m-0 text-sm font-semibold">{t('bookBy', { activity: a.name, date: fmtDate(a.bookBy!, locale, { weekday: 'short', day: 'numeric', month: 'long' }) })}</p>
                {n != null && <p className={`m-0 text-[13px] ${n <= 7 ? 'font-semibold text-pl-gap' : 'text-pl-muted'}`}>{n < 0 ? t('late', { days: -n }) : n === 0 ? t('today') : t('daysLeft', { days: n })}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {(n == null || n >= 0) && <Button size="sm" onClick={() => remind(a)} aria-label={t('remindLabel', { activity: a.name })}><Icon name="bell" size={16} />{t('remind')}</Button>}
                  {canTick && <Button size="sm" onClick={() => update(p => updateActivity(p, a.id, { booked: true }))} aria-label={t('bookedLabel', { activity: a.name })}><Icon name="check" size={16} />{t('booked')}</Button>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <Button className="mt-3" onClick={onCalendar}><Icon name="calendar" size={18} />{t('toCalendar')}</Button>
    </section>
  )
}
