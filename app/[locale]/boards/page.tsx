'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams, useRouter } from 'next/navigation'
import AuthButton from '@/components/AuthButton'
import { useAuth } from '@/components/AuthProvider'
import { Button, Icon } from '@/components/planner/ui'
import { fetchCloudBoards, deleteCloudBoard, fetchCloudBoard, type CloudBoard } from '@/lib/cloud-boards'
import { deleteSave, listSaves, loadSave, saveCurrent, type SaveEntry } from '@/lib/plan/storage'
import { planSummary } from '@/lib/plan/coverage'
import { formatDuration } from '@/lib/plan/time'
import { fmtDate, formatMoney, rangeLabel } from '@/lib/plan/format'
import type { PlanV2 } from '@/lib/plan/types'

export default function BoardsPage() {
  const { locale } = useParams() as { locale: string }
  const router = useRouter()
  const { user } = useAuth()
  const t = useTranslations('boards')
  const ct = useTranslations('common')
  const pt = useTranslations('planner')

  const [saves, setSaves] = useState<SaveEntry[]>([])
  const [cloud, setCloud] = useState<CloudBoard[]>([])
  const [cloudState, setCloudState] = useState<'idle' | 'loading' | 'error'>('idle')

  useEffect(() => { setSaves(listSaves()) }, [])
  useEffect(() => {
    if (!user) { setCloud([]); return }
    setCloudState('loading')
    fetchCloudBoards().then(b => { setCloud(b); setCloudState('idle') }).catch(() => setCloudState('error'))
  }, [user])

  const plans = useMemo(() => {
    const m = new Map<string, PlanV2>()
    for (const s of saves) { const p = loadSave(s.name); if (p) m.set(s.name, p) }
    return m
  }, [saves])

  const open = (plan: PlanV2) => { saveCurrent(plan); router.push(`/${locale}/calendar`) }

  return (
    <div className="pl-page min-h-screen">
      <a href="#main" className="pl-skip">{ct('skipToContent')}</a>
      <header className="pl-glass sticky top-0 z-30" style={{ boxShadow: 'none' }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link href={`/${locale}/calendar`} className="flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-pl-accent no-underline"><Icon name="chevronLeft" size={18} />{pt('backToPlan')}</Link>
          <h1 className="m-0 flex-1 font-display text-xl font-bold">{t('title')}</h1>
          <AuthButton variant="dark" />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-6 outline-none sm:px-6">
        <p className="m-0 text-sm text-pl-muted">{t('localNotice')}</p>

        <section aria-labelledby="local-title">
          <h2 id="local-title" className="m-0 mb-3 font-display text-lg font-bold">{t('localBoards')}</h2>
          {saves.length === 0 ? (
            <div className="pl-card p-6">
              <p className="m-0 font-semibold">{t('noBoards')}</p>
              <p className="mb-3 mt-1 text-sm text-pl-muted">{t('noBoardsDesc')}</p>
              <Link href={`/${locale}/calendar`} className="inline-flex min-h-[44px] items-center rounded-[10px] bg-pl-accent px-4 text-sm font-semibold text-pl-onaccent no-underline">{t('createNewDesc')}</Link>
            </div>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 p-0">
              {saves.map(s => {
                const plan = plans.get(s.name)
                if (!plan) return null
                const sum = planSummary(plan)
                return (
                  <li key={s.name} className="pl-card flex flex-col gap-3 p-5">
                    <div>
                      <h3 className="m-0 truncate text-base font-bold">{s.name}</h3>
                      <p className="m-0 text-[13px] text-pl-muted">{rangeLabel(plan.startDate, plan.endDate, locale)} · {pt('peopleCount', { count: plan.people.length })}</p>
                    </div>
                    <dl className="m-0 grid grid-cols-2 gap-2 text-sm">
                      <div className={`rounded-xl p-2.5 ${sum.uncoveredMinutes ? 'bg-pl-gapbg' : 'bg-pl-okbg'}`}>
                        <dt className="text-xs font-semibold text-pl-muted">{t('uncovered')}</dt>
                        <dd className={`m-0 font-display text-lg font-bold ${sum.uncoveredMinutes ? 'text-pl-gap' : 'text-pl-ok'}`}>{sum.uncoveredMinutes ? formatDuration(sum.uncoveredMinutes) : pt('allCovered')}</dd>
                      </div>
                      <div className="rounded-xl bg-pl-subtle p-2.5">
                        <dt className="text-xs font-semibold text-pl-muted">{t('totalCost')}</dt>
                        <dd className="m-0 font-display text-lg font-bold">{formatMoney(sum.cost.total, plan, locale)}</dd>
                      </div>
                    </dl>
                    <p className="m-0 text-xs text-pl-muted">{t('lastUpdated')}: {fmtDate(s.timestamp.slice(0, 10), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Button variant="primary" size="sm" onClick={() => open(plan)}>{ct('load')}</Button>
                      <Link href={`/${locale}/compare?boardA=${encodeURIComponent('local:' + s.name)}`} className="inline-flex min-h-[36px] items-center rounded-[10px] border border-pl-field px-3 text-[13px] font-semibold text-pl-ink no-underline">{t('compare')}</Link>
                      <Button size="sm" variant="danger" className="ml-auto" onClick={() => { if (window.confirm(t('deleteMessage', { name: s.name }))) { deleteSave(s.name); setSaves(listSaves()) } }} aria-label={`${ct('delete')} ${s.name}`}><Icon name="trash" size={16} /></Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="cloud-title">
          <h2 id="cloud-title" className="m-0 mb-3 font-display text-lg font-bold">{t('cloudBoards')}</h2>
          {!user ? (
            <div className="pl-card flex flex-wrap items-center gap-3 p-5"><p className="m-0 flex-[1_1_260px] text-sm">{t('signInToSync')}</p><AuthButton variant="dark" /></div>
          ) : cloudState === 'loading' ? (
            <p className="text-sm text-pl-muted">{ct('loading')}</p>
          ) : cloudState === 'error' ? (
            <p role="alert" className="text-sm font-semibold text-pl-gap">{ct('error')}</p>
          ) : cloud.length === 0 ? (
            <p className="text-sm text-pl-muted">{t('noCloudBoards')}</p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 p-0">
              {cloud.map(b => (
                <li key={b.id} className="pl-card flex items-center gap-3 p-4">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{b.name}</span>
                    <span className="text-xs text-pl-muted">{fmtDate(b.updatedAt.slice(0, 10), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </span>
                  <Button size="sm" variant="primary" onClick={async () => { try { open((await fetchCloudBoard(b.id)).state) } catch { setCloudState('error') } }}>{ct('load')}</Button>
                  <Button size="sm" variant="danger" aria-label={`${ct('delete')} ${b.name}`} onClick={async () => {
                    if (!window.confirm(t('deleteCloudMessage', { name: b.name }))) return
                    try { await deleteCloudBoard(b.id); setCloud(c => c.filter(x => x.id !== b.id)) } catch { setCloudState('error') }
                  }}><Icon name="trash" size={16} /></Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
