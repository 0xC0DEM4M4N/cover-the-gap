'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { createDefaultState } from '@/lib/types'
import { createPlan, starterActivities } from '@/lib/plan/edit'
import { formatTime, parseTime } from '@/lib/plan/time'
import { DEFAULT_DAY } from '@/lib/plan/types'
import { deleteSave, listSaves, loadSave } from '@/lib/plan/storage'
import { loadShareFromUrl } from '@/lib/plan/share'
import { fmtDate } from '@/lib/plan/format'
import { usePlan } from './PlanProvider'
import { Button, Field, Icon, inputClass } from './ui'

export default function StartScreen({ locale }: { locale: string }) {
  const t = useTranslations('planner')
  const ct = useTranslations('common')
  const { replace } = usePlan()
  const defaults = createDefaultState()
  const [name, setName] = useState('')
  const [start, setStart] = useState(defaults.startDate)
  const [end, setEnd] = useState(defaults.endDate)
  const [from, setFrom] = useState(formatTime(DEFAULT_DAY.start))
  const [until, setUntil] = useState(formatTime(DEFAULT_DAY.end))
  const [kids, setKids] = useState<string[]>([''])
  const [error, setError] = useState<string | null>(null)
  const [saves, setSaves] = useState(() => listSaves())
  const [link, setLink] = useState('')
  const [linkState, setLinkState] = useState<'idle' | 'loading' | 'failed'>('idle')

  const create = () => {
    const s = parseTime(from), e = parseTime(until)
    if (!start || !end || end < start) { setError(t('errorDates')); return }
    if (s == null || e == null || e <= s) { setError(t('errorTimes')); return }
    const plan = createPlan({
      name: name || t('defaultPlanName'),
      startDate: start,
      endDate: end,
      day: { start: s, end: e },
      people: kids.map(k => ({ name: k })),
      activities: starterActivities({ camp: t('starter.camp'), grandparents: t('starter.grandparents'), parentOff: t('starter.parentOff'), holiday: t('starter.holiday'), school: t('starter.school') }),
      currency: locale === 'fr' ? 'EUR' : 'GBP',
    })
    replace(plan)
  }

  const importLink = async () => {
    setLinkState('loading')
    const loaded = await loadShareFromUrl(link.trim()).catch(() => null)
    if (!loaded) { setLinkState('failed'); return }
    const { editKey: _drop, ...plan } = loaded.plan
    replace(plan)
  }

  return (
    <main id="main" className="mx-auto flex max-w-[1100px] flex-wrap items-start gap-6 px-4 py-8 sm:px-6">
      <section className="pl-card min-w-0 flex-[2_1_420px] p-6" aria-labelledby="start-title">
        <h1 id="start-title" className="m-0 font-display text-2xl font-bold">{t('startTitle')}</h1>
        <p className="mb-5 mt-1.5 text-[15px] text-pl-muted">{t('startIntro')}</p>
        <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); create() }}>
          <Field label={t('planName')}>{id => <input id={id} className={inputClass} value={name} placeholder={t('defaultPlanName')} onChange={e => setName(e.target.value)} />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('starts')}>{id => <input id={id} type="date" className={inputClass} value={start} onChange={e => setStart(e.target.value)} />}</Field>
            <Field label={t('ends')}>{id => <input id={id} type="date" className={inputClass} value={end} onChange={e => setEnd(e.target.value)} />}</Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('coverFrom')} hint={t('dayLengthHint')}>{id => <input id={id} type="time" step={900} className={inputClass} value={from} onChange={e => setFrom(e.target.value)} />}</Field>
            <Field label={t('coverUntil')}>{id => <input id={id} type="time" step={900} className={inputClass} value={until} onChange={e => setUntil(e.target.value)} />}</Field>
          </div>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('whoNeedsCover')}</legend>
            {kids.map((k, i) => (
              <div key={i} className="flex gap-2">
                <label className="sr-only" htmlFor={`kid-${i}`}>{t('childName', { n: i + 1 })}</label>
                <input id={`kid-${i}`} className={inputClass} value={k} placeholder={t('personFallback', { n: i + 1 })} onChange={e => setKids(kids.map((x, j) => (j === i ? e.target.value : x)))} />
                {kids.length > 1 && (
                  <button type="button" aria-label={t('removeChild', { n: i + 1 })} onClick={() => setKids(kids.filter((_, j) => j !== i))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] hover:bg-pl-subtle"><Icon name="close" size={18} /></button>
                )}
              </div>
            ))}
            <Button variant="ghost" className="self-start" onClick={() => setKids([...kids, ''])}><Icon name="plus" size={18} />{t('addChild')}</Button>
          </fieldset>
          {error && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
          <Button variant="primary" type="submit" className="self-start">{t('createPlan')}</Button>
        </form>
      </section>

      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
        {saves.length > 0 && (
          <section className="pl-card p-5" aria-labelledby="saved-title">
            <h2 id="saved-title" className="m-0 text-base font-bold">{ct('loadExisting')}</h2>
            <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
              {saves.map(s => (
                <li key={s.name} className="flex items-center gap-2">
                  <button type="button" className="flex min-h-[48px] flex-1 flex-col items-start justify-center rounded-[10px] bg-pl-subtle px-3 text-left" onClick={() => { const p = loadSave(s.name); if (p) replace(p) }}>
                    <span className="text-sm font-semibold">{s.name}</span>
                    <span className="text-xs text-pl-muted">{fmtDate(s.timestamp.slice(0, 10), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </button>
                  <button type="button" aria-label={t('deleteSaved', { name: s.name })} className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-pl-subtle"
                    onClick={() => { if (window.confirm(t('deleteSavedConfirm', { name: s.name }))) { deleteSave(s.name); setSaves(listSaves()) } }}>
                    <Icon name="trash" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="pl-card p-5" aria-labelledby="import-title">
          <h2 id="import-title" className="m-0 text-base font-bold">{t('importTitle')}</h2>
          <p className="mb-3 mt-1 text-sm text-pl-muted">{t('importIntro')}</p>
          <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); if (link.trim()) importLink() }}>
            <label className="sr-only" htmlFor="import-link">{t('shareLink')}</label>
            <input id="import-link" className={inputClass} value={link} placeholder="https://…" onChange={e => { setLink(e.target.value); setLinkState('idle') }} />
            {linkState === 'failed' && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{t('importFailed')}</p>}
            <Button type="submit" disabled={!link.trim() || linkState === 'loading'}>{linkState === 'loading' ? ct('loading') : t('importButton')}</Button>
          </form>
        </section>
        <Link href={`/${locale}/demo`} className="pl-card block p-5 text-sm font-semibold text-pl-accent">{t('tryDemo')} →</Link>
      </div>
    </main>
  )
}
