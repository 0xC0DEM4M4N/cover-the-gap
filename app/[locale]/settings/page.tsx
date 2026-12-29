'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PlanProvider, usePlan } from '@/components/planner/PlanProvider'
import { Button, Field, Icon, Swatch, inputClass } from '@/components/planner/ui'
import { priceLabel } from '@/components/planner/ActivitiesPanel'
import { personName } from '@/components/planner/MonthView'
import AuthButton from '@/components/AuthButton'
import LocaleSwitcher from '@/components/LocaleSwitcher'
import { useAuth } from '@/components/AuthProvider'
import { useTheme, type ThemePreference } from '@/components/ThemeProvider'
import { HOLIDAY_COUNTRIES, CURRENCIES } from '@/lib/types'
import type { Activity, PlanV2, PricePer } from '@/lib/plan/types'
import {
  ACTIVITY_COLOURS, activityUsage, addActivity, addPerson, deleteActivity, movePerson, removePerson, renamePlan,
  setDates, setDay, updateActivity, updatePerson, updatePlan,
} from '@/lib/plan/edit'
import { formatTime, parseTime } from '@/lib/plan/time'
import { deleteSave, listSaves, loadSave, saveCurrent } from '@/lib/plan/storage'
import { deleteAccount, saveCloudBoard } from '@/lib/cloud-boards'
import { PERSON_COLOURS, personColor, shortLabels } from '@/lib/plan/people'
import { textOn } from '@/lib/plan/color'
import { addAdult, leaveUse, removeAdult, updateAdult } from '@/lib/plan/leave'
import { fmtDate } from '@/lib/plan/format'

type Tab = 'people' | 'plan' | 'activities' | 'leave' | 'region' | 'display' | 'account'
const TABS: Tab[] = ['people', 'plan', 'activities', 'leave', 'region', 'display', 'account']

export default function SettingsPage() {
  return (
    <PlanProvider>
      <Settings />
    </PlanProvider>
  )
}

function Settings() {
  const { locale } = useParams() as { locale: string }
  const t = useTranslations('planner.settingsPage')
  const pt = useTranslations('planner')
  const { plan, status } = usePlan()
  const [tab, setTab] = useState<Tab>('people')

  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as Tab
    if (TABS.includes(fromHash)) setTab(fromHash)
  }, [])

  const choose = (next: Tab) => {
    setTab(next)
    history.replaceState(null, '', '#' + next)
  }

  if (status === 'loading') return <div className="pl-page min-h-screen" aria-busy="true" />

  return (
    <div className="pl-page min-h-screen">
      <a href="#settings-main" className="pl-skip">{pt('skipToPlan')}</a>
      <header className="pl-glass sticky top-0 z-30" style={{ boxShadow: 'none' }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link href={`/${locale}/calendar`} className="flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-pl-accent no-underline"><Icon name="chevronLeft" size={18} />{t('back')}</Link>
          <h1 className="m-0 flex-1 font-display text-xl font-bold">{t('title')}{plan?.name ? ` · ${plan.name}` : ''}</h1>
          <Link href={`/${locale}/calendar`} className="flex min-h-[44px] items-center rounded-[10px] bg-pl-accent px-4 text-sm font-semibold text-pl-onaccent no-underline">{t('done')}</Link>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1200px] flex-wrap items-start gap-6 px-4 py-6 sm:px-6">
        <nav aria-label={t('sections')} className="flex flex-[1_1_220px] flex-col gap-1">
          {TABS.map(id => (
            <button key={id} type="button" onClick={() => choose(id)} aria-current={tab === id ? 'page' : undefined}
              className={`min-h-[44px] rounded-[10px] px-3.5 text-left text-[15px] ${tab === id ? 'bg-pl-surface font-bold shadow-sm' : 'text-pl-ink2 hover:bg-pl-subtle'}`}>
              {t(`tabs.${id}`)}
            </button>
          ))}
          <p className="mx-3 mt-4 text-xs leading-relaxed text-pl-muted">{t('scopeNote')}</p>
        </nav>

        <main id="settings-main" className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {!plan && ['people', 'plan', 'activities', 'leave'].includes(tab) ? (
            <section className="pl-card p-6">
              <p className="m-0 text-[15px]">{t('noPlan')}</p>
              <Link href={`/${locale}/calendar`} className="mt-3 inline-flex min-h-[44px] items-center rounded-[10px] bg-pl-accent px-4 text-sm font-semibold text-pl-onaccent no-underline">{t('createOne')}</Link>
            </section>
          ) : (
            <>
              {tab === 'people' && plan && <PeopleSection plan={plan} locale={locale} />}
              {tab === 'plan' && plan && <PlanSection plan={plan} />}
              {tab === 'activities' && plan && <ActivitiesSection plan={plan} locale={locale} />}
              {tab === 'leave' && plan && <LeaveSection plan={plan} />}
              {tab === 'region' && <RegionSection plan={plan} locale={locale} />}
              {tab === 'display' && <DisplaySection />}
              {tab === 'account' && <AccountSection plan={plan} locale={locale} />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function Section({ title, intro, children, id }: { title: string; intro?: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="pl-card p-6" aria-labelledby={id}>
      <h2 id={id} className="m-0 font-display text-xl font-bold">{title}</h2>
      {intro && <p className="mb-4 mt-1 text-sm text-pl-muted">{intro}</p>}
      <div className={intro ? '' : 'mt-4'}>{children}</div>
    </section>
  )
}

// ------------------------------------------------------------------ people

function PeopleSection({ plan, locale }: { plan: PlanV2; locale: string }) {
  const t = useTranslations('planner.settingsPage')
  const pt = useTranslations('planner')
  const { update } = usePlan()
  const [newName, setNewName] = useState('')
  const [newAge, setNewAge] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const labels = shortLabels(plan.people.map((p, i) => p.name || String(i + 1)))

  const add = () => {
    if (!newName.trim()) return
    update(p => addPerson(p, newName, newAge ? Number(newAge) : undefined).plan)
    setNewName('')
    setNewAge('')
  }

  return (
    <>
      <Section id="people-title" title={t('peopleTitle')} intro={t('peopleIntro')}>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {plan.people.map((p, i) => (
            <li key={p.id} className="rounded-xl bg-pl-subtle p-3" style={{ boxShadow: `inset 4px 0 0 ${personColor(plan, p.id)}` }}>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-9 min-w-9 items-center justify-center rounded-full px-1.5 text-sm font-bold" style={{ background: personColor(plan, p.id), color: textOn(personColor(plan, p.id)) }}>{labels[i]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{personName(plan, p.id, pt)}</span>
                  <span className="text-[13px] text-pl-muted">
                    {p.age != null ? t('age', { age: p.age }) + ' · ' : ''}
                    {t('needsCover', { from: formatTime((p.day || plan.day).start), until: formatTime((p.day || plan.day).end) })}
                  </span>
                </span>
                <button type="button" aria-label={t('moveUp', { name: personName(plan, p.id, pt) })} disabled={i === 0} onClick={() => update(x => movePerson(x, p.id, -1))} className="hidden h-10 w-10 items-center justify-center rounded-lg hover:bg-pl-surface disabled:opacity-30 sm:flex"><Icon name="chevronLeft" size={18} className="rotate-90" /></button>
                <Button size="sm" onClick={() => setEditing(editing === p.id ? null : p.id)} aria-expanded={editing === p.id}>{t('edit')}</Button>
              </div>
              {editing === p.id && <PersonEditor plan={plan} personId={p.id} onDone={() => setEditing(null)} />}
            </li>
          ))}
        </ul>
        <form className="mt-3 flex flex-wrap items-end gap-2.5 rounded-xl border border-dashed border-pl-field p-3.5" onSubmit={e => { e.preventDefault(); add() }}>
          <div className="flex-[2_1_160px]"><Field label={t('name')}>{id => <input id={id} className={inputClass} value={newName} placeholder={t('namePlaceholder')} onChange={e => setNewName(e.target.value)} />}</Field></div>
          <div className="flex-[1_1_80px]"><Field label={t('ageOptional')}>{id => <input id={id} type="number" min={0} max={25} inputMode="numeric" className={inputClass} value={newAge} onChange={e => setNewAge(e.target.value)} />}</Field></div>
          <Button variant="primary" type="submit" disabled={!newName.trim()}>{t('addPerson')}</Button>
        </form>
      </Section>
      <Section id="sharing-title" title={t('sharingTitle')} intro={t('sharingIntro')}>
        <Link href={`/${locale}/calendar`} className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-pl-field px-4 text-sm font-semibold text-pl-ink no-underline"><Icon name="share" size={18} />{t('sharingCta')}</Link>
        <p className="mb-0 mt-3 text-xs text-pl-muted">{t('sharingFuture')}</p>
      </Section>
    </>
  )
}

function PersonEditor({ plan, personId, onDone }: { plan: PlanV2; personId: string; onDone: () => void }) {
  const t = useTranslations('planner.settingsPage')
  const { update } = usePlan()
  const person = plan.people.find(p => p.id === personId)!
  const [name, setName] = useState(person.name)
  const [age, setAge] = useState(person.age != null ? String(person.age) : '')
  const [ownHours, setOwnHours] = useState(!!person.day)
  const [from, setFrom] = useState(formatTime((person.day || plan.day).start))
  const [until, setUntil] = useState(formatTime((person.day || plan.day).end))
  const [color, setColor] = useState(personColor(plan, personId))
  const [error, setError] = useState<string | null>(null)
  const colourNames = t.raw('colourNames') as string[]
  const custom = !(PERSON_COLOURS as readonly string[]).includes(color)

  const save = () => {
    const s = parseTime(from), e = parseTime(until)
    if (ownHours && (s == null || e == null || e <= s)) { setError(t('errorTimes')); return }
    update(p => updatePerson(p, personId, { name: name.trim(), age: age ? Number(age) : undefined, day: ownHours ? { start: s!, end: e! } : undefined, color }))
    onDone()
  }

  return (
    <form className="mt-3 flex flex-col gap-3 border-t border-pl-line pt-3" onSubmit={e => { e.preventDefault(); save() }}>
      <div className="grid grid-cols-[2fr_1fr] gap-2.5">
        <Field label={t('name')}>{id => <input id={id} className={inputClass} value={name} onChange={e => setName(e.target.value)} />}</Field>
        <Field label={t('ageOptional')}>{id => <input id={id} type="number" min={0} max={25} className={inputClass} value={age} onChange={e => setAge(e.target.value)} />}</Field>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('colour')}</legend>
        <div className="flex flex-wrap gap-2">
          {PERSON_COLOURS.map((c, i) => (
            <label key={c} className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pl-focus" style={{ background: c }} title={colourNames[i]}>
              <input type="radio" name={`colour-${personId}`} value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" aria-label={colourNames[i]} />
              {color === c && <Icon name="check" size={20} className="text-white" />}
            </label>
          ))}
          <label
            className="relative flex h-11 cursor-pointer items-center gap-2 rounded-full border border-dashed border-pl-field pl-1.5 pr-3.5 text-sm font-semibold focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pl-focus"
            style={custom ? { borderStyle: 'solid', borderColor: 'transparent', boxShadow: 'inset 0 0 0 2px var(--pl-ink)' } : undefined}
          >
            <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: custom ? color : 'conic-gradient(#e44, #ec4, #4c6, #4ae, #a4e, #e44)', color: custom ? textOn(color) : undefined }}>
              {custom && <Icon name="check" size={18} />}
            </span>
            {t('colourCustom')}
            <input type="color" value={color} onChange={e => setColor(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
        </div>
      </fieldset>
      <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={ownHours} onChange={e => setOwnHours(e.target.checked)} />{t('ownHours')}</label>
      {ownHours && (
        <div className="grid grid-cols-2 gap-2.5">
          <Field label={t('from')}>{id => <input id={id} type="time" step={900} className={inputClass} value={from} onChange={e => setFrom(e.target.value)} />}</Field>
          <Field label={t('until')}>{id => <input id={id} type="time" step={900} className={inputClass} value={until} onChange={e => setUntil(e.target.value)} />}</Field>
        </div>
      )}
      {error && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" type="submit">{t('save')}</Button>
        <Button onClick={onDone}>{t('cancel')}</Button>
        {plan.people.length > 1 && (
          <Button variant="danger" className="ml-auto" onClick={() => { if (window.confirm(t('removePersonConfirm', { name: person.name || t('thisPerson') }))) { update(p => removePerson(p, personId)); onDone() } }}>
            {t('removePerson')}
          </Button>
        )}
      </div>
    </form>
  )
}

// ------------------------------------------------------------------ plan & day

function PlanSection({ plan }: { plan: PlanV2 }) {
  const t = useTranslations('planner.settingsPage')
  const { update } = usePlan()
  const [name, setName] = useState(plan.name)
  const [start, setStart] = useState(plan.startDate)
  const [end, setEnd] = useState(plan.endDate)
  const [from, setFrom] = useState(formatTime(plan.day.start))
  const [until, setUntil] = useState(formatTime(plan.day.end))
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const save = () => {
    const s = parseTime(from), e = parseTime(until)
    if (!start || !end || end < start) { setMsg({ ok: false, text: t('errorDates') }); return }
    if (s == null || e == null || e <= s) { setMsg({ ok: false, text: t('errorTimes') }); return }
    update(p => {
      let next = renamePlan(p, name)
      if (start !== p.startDate || end !== p.endDate) next = setDates(next, start, end)
      if (s !== p.day.start || e !== p.day.end) next = setDay(next, { start: s, end: e })
      return next
    })
    setMsg({ ok: true, text: t('saved') })
  }

  const total = (() => { const s = parseTime(from), e = parseTime(until); return s != null && e != null && e > s ? { s, e } : null })()

  return (
    <Section id="plan-title" title={t('planTitle')}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); save() }}>
        <Field label={t('planName')}>{id => <input id={id} className={inputClass} value={name} onChange={e => setName(e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('starts')}>{id => <input id={id} type="date" className={inputClass} value={start} onChange={e => setStart(e.target.value)} />}</Field>
          <Field label={t('ends')}>{id => <input id={id} type="date" className={inputClass} value={end} onChange={e => setEnd(e.target.value)} />}</Field>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="p-0 text-[13px] font-semibold">{t('dayLength')}</legend>
          <p className="mb-2.5 mt-0.5 text-[13px] text-pl-muted">{t('dayLengthHint')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('from')}>{id => <input id={id} type="time" step={900} className={inputClass} value={from} onChange={e => setFrom(e.target.value)} />}</Field>
            <Field label={t('until')}>{id => <input id={id} type="time" step={900} className={inputClass} value={until} onChange={e => setUntil(e.target.value)} />}</Field>
          </div>
          {total && (
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-pl-subtle" aria-hidden="true">
              <div className="h-full rounded-full bg-pl-accent" style={{ marginLeft: `${(total.s / 1440) * 100}%`, width: `${((total.e - total.s) / 1440) * 100}%` }} />
            </div>
          )}
        </fieldset>
        <label className="flex items-center gap-2.5 text-[15px]">
          <input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={plan.includeWeekends} onChange={e => update(p => updatePlan(p, { includeWeekends: e.target.checked }))} />
          {t('weekends')}
        </label>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`m-0 text-sm font-semibold ${msg.ok ? 'text-pl-ok' : 'text-pl-gap'}`}>{msg.text}</p>}
        <Button variant="primary" type="submit" className="self-start">{t('save')}</Button>
        <p className="m-0 text-xs text-pl-muted">{t('datesNote')}</p>
      </form>
    </Section>
  )
}

// ------------------------------------------------------------------ activities

const PER: PricePer[] = ['day', 'session', 'hour', 'free']

function ActivitiesSection({ plan, locale }: { plan: PlanV2; locale: string }) {
  const t = useTranslations('planner.settingsPage')
  const pt = useTranslations('planner')
  const { update } = usePlan()
  const [editing, setEditing] = useState<string | null>(null)
  const [newName, setNewName] = useState('')

  return (
    <Section id="activities" title={t('activitiesTitle')} intro={t('activitiesIntro')}>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {plan.activities.map(a => (
          <li key={a.id} className="rounded-xl bg-pl-subtle p-3">
            <div className="flex items-center gap-3">
              <Swatch color={a.color} size={16} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{a.name}</span>
                <span className="text-[13px] text-pl-muted">{priceLabel(a.price, plan, locale, pt)}{a.kind === 'school' ? ` · ${t('kindSchool')}` : ''}{a.bookBy ? ` · ${a.booked ? t('isBooked') : t('bookByShort', { date: fmtDate(a.bookBy, locale, { day: 'numeric', month: 'short' }) })}` : ''}</span>
              </span>
              <Button size="sm" onClick={() => setEditing(editing === a.id ? null : a.id)} aria-expanded={editing === a.id}>{t('edit')}</Button>
            </div>
            {editing === a.id && <ActivityEditor plan={plan} activity={a} onDone={() => setEditing(null)} />}
          </li>
        ))}
      </ul>
      <form className="mt-3 flex flex-wrap items-end gap-2.5 rounded-xl border border-dashed border-pl-field p-3.5" onSubmit={e => { e.preventDefault(); if (newName.trim()) { update(p => addActivity(p, { name: newName }).plan); setNewName('') } }}>
        <div className="flex-[1_1_220px]"><Field label={t('newActivity')}>{id => <input id={id} className={inputClass} value={newName} placeholder={t('activityPlaceholder')} onChange={e => setNewName(e.target.value)} />}</Field></div>
        <Button variant="primary" type="submit" disabled={!newName.trim()}>{t('addActivity')}</Button>
      </form>
    </Section>
  )
}

function ActivityEditor({ plan, activity, onDone }: { plan: PlanV2; activity: Activity; onDone: () => void }) {
  const t = useTranslations('planner.settingsPage')
  const { update } = usePlan()
  const [name, setName] = useState(activity.name)
  const [color, setColor] = useState(activity.color)
  const [per, setPer] = useState<PricePer>(activity.price.per)
  const [amount, setAmount] = useState(activity.price.amount ? String(activity.price.amount) : '')
  const [school, setSchool] = useState(activity.kind === 'school')
  const [bookBy, setBookBy] = useState(activity.bookBy || '')
  const [booked, setBooked] = useState(!!activity.booked)
  const [leaveFor, setLeaveFor] = useState(activity.leaveFor || [])
  const uses = activityUsage(plan, activity.id)

  const save = () => {
    const value = per === 'free' ? 0 : Math.max(0, Number(amount.replace(',', '.')) || 0)
    update(p => updateActivity(p, activity.id, { name: name.trim() || activity.name, color, kind: school ? 'school' : 'care', price: { amount: value, per }, leaveFor: leaveFor.length ? leaveFor : undefined, bookBy: bookBy || undefined, booked: booked || undefined }))
    onDone()
  }

  return (
    <form className="mt-3 flex flex-col gap-3 border-t border-pl-line pt-3" onSubmit={e => { e.preventDefault(); save() }}>
      <Field label={t('name')}>{id => <input id={id} className={inputClass} value={name} onChange={e => setName(e.target.value)} />}</Field>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('colour')}</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {ACTIVITY_COLOURS.map(c => (
            <label key={c} className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg ${color === c ? 'ring-[3px] ring-pl-ink ring-offset-2' : ''}`} style={{ background: c }}>
              <input type="radio" name={`colour-${activity.id}`} className="sr-only" checked={color === c} onChange={() => setColor(c)} aria-label={c} />
            </label>
          ))}
          <label className="flex h-9 items-center gap-2 rounded-lg border border-pl-field px-2 text-[13px]">
            {t('custom')}<input type="color" value={color} onChange={e => setColor(e.target.value.toUpperCase())} className="h-6 w-8 border-0 bg-transparent p-0" />
          </label>
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t('pricedBy')}>{id => (
          <select id={id} className={inputClass} value={per} onChange={e => setPer(e.target.value as PricePer)}>
            {PER.map(p => <option key={p} value={p}>{t(`per.${p}`)}</option>)}
          </select>
        )}</Field>
        <Field label={t('price')}>{id => <input id={id} inputMode="decimal" disabled={per === 'free'} className={inputClass} value={per === 'free' ? '' : amount} onChange={e => setAmount(e.target.value)} />}</Field>
      </div>
      <div className="grid items-end gap-2.5 sm:grid-cols-2">
        <Field label={t('bookBy')} hint={t('bookByHint')}>{id => <input id={id} type="date" className={inputClass} value={bookBy} onChange={e => setBookBy(e.target.value)} />}</Field>
        <label className="flex min-h-[44px] items-center gap-2.5 self-start text-sm sm:mt-6"><input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={booked} onChange={e => setBooked(e.target.checked)} />{t('alreadyBooked')}</label>
      </div>
      {(plan.adults || []).length > 0 && (
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1 p-0 text-[13px] font-semibold">{t('usesLeave')}</legend>
          <div className="flex flex-wrap gap-x-5">
            {plan.adults!.map(a => (
              <label key={a.id} className="flex min-h-[44px] items-center gap-2.5 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={leaveFor.includes(a.id)} onChange={e => setLeaveFor(e.target.checked ? [...leaveFor, a.id] : leaveFor.filter(x => x !== a.id))} />{a.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[var(--pl-accent)]" checked={school} onChange={e => setSchool(e.target.checked)} />
        <span>{t('countsAsSchool')}<span className="block text-xs text-pl-muted">{t('countsAsSchoolHint')}</span></span>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" type="submit">{t('save')}</Button>
        <Button onClick={onDone}>{t('cancel')}</Button>
        <Button variant="danger" className="ml-auto" onClick={() => { if (window.confirm(uses ? t('deleteActivityConfirmUsed', { name: activity.name, count: uses }) : t('deleteActivityConfirm', { name: activity.name }))) { update(p => deleteActivity(p, activity.id)); onDone() } }}>
          {t('deleteActivity')}
        </Button>
      </div>
    </form>
  )
}

// ------------------------------------------------------------------ leave

function LeaveSection({ plan }: { plan: PlanV2 }) {
  const t = useTranslations('planner.settingsPage')
  const lt = useTranslations('planner.leave')
  const { update } = usePlan()
  const [name, setName] = useState('')
  const [days, setDays] = useState('')
  const use = leaveUse(plan)

  const add = () => {
    if (!name.trim()) return
    update(p => addAdult(p, name, Number(days.replace(',', '.')), t('offWork', { name: name.trim() })))
    setName('')
    setDays('')
  }

  return (
    <Section id="leave-title" title={t('leaveTitle')} intro={t('leaveIntro')}>
      {use.length > 0 && (
        <ul className="m-0 mb-3 flex list-none flex-col gap-2 p-0">
          {use.map(u => (
            <li key={u.adult.id} className="flex flex-wrap items-end gap-2.5 rounded-xl bg-pl-subtle p-3.5">
              <div className="flex-[2_1_140px]"><Field label={t('name')}>{id => <input id={id} className={inputClass} defaultValue={u.adult.name} onBlur={e => { const v = e.target.value.trim(); if (v && v !== u.adult.name) update(p => updateAdult(p, u.adult.id, { name: v })); else e.target.value = u.adult.name }} />}</Field></div>
              <div className="flex-[1_1_100px]"><Field label={t('leaveDays')}>{id => <input id={id} type="number" min={0} max={366} step={0.5} inputMode="decimal" className={inputClass} defaultValue={u.adult.allowance} onBlur={e => { const v = Number(e.target.value); if (v !== u.adult.allowance) update(p => updateAdult(p, u.adult.id, { allowance: v })) }} />}</Field></div>
              <Button variant="danger" onClick={() => { if (window.confirm(t('removeAdultConfirm', { name: u.adult.name }))) update(p => removeAdult(p, u.adult.id)) }} aria-label={t('removeAdult', { name: u.adult.name })}>{t('removePerson')}</Button>
              <p className={`m-0 basis-full text-[13px] font-semibold ${u.left < 0 ? 'text-pl-gap' : 'text-pl-muted'}`} aria-live="polite">{lt('used', { used: u.used, allowance: u.adult.allowance })} · {u.left < 0 ? lt('over', { days: -u.left }) : lt('left', { days: u.left })}</p>
            </li>
          ))}
        </ul>
      )}
      <form className="flex flex-wrap items-end gap-2.5 rounded-xl border border-dashed border-pl-field p-3.5" onSubmit={e => { e.preventDefault(); add() }}>
        <div className="flex-[2_1_140px]"><Field label={t('name')}>{id => <input id={id} className={inputClass} value={name} placeholder={t('adultPlaceholder')} onChange={e => setName(e.target.value)} />}</Field></div>
        <div className="flex-[1_1_100px]"><Field label={t('leaveDays')}>{id => <input id={id} type="number" min={0} max={366} step={0.5} inputMode="decimal" className={inputClass} value={days} onChange={e => setDays(e.target.value)} />}</Field></div>
        <Button variant="primary" type="submit" disabled={!name.trim()}>{t('addAdult')}</Button>
      </form>
      <ul className="mb-0 mt-4 flex flex-col gap-1.5 pl-5 text-[13px] text-pl-muted">
        <li>{t('leaveNoteBook')}</li>
        <li>{t('leaveNoteHalf')}</li>
        <li>{t('leaveNoteBoth')}</li>
      </ul>
    </Section>
  )
}

// ------------------------------------------------------------------ region

function RegionSection({ plan, locale }: { plan: PlanV2 | null; locale: string }) {
  const t = useTranslations('planner.settingsPage')
  const ctry = useTranslations('countries')
  const { update } = usePlan()
  return (
    <Section id="region-title" title={t('regionTitle')}>
      <div className="flex flex-col gap-4">
        <Field label={t('language')} hint={t('languageHint')}>{() => <LocaleSwitcher className={inputClass} />}</Field>
        {plan && (
          <>
            <Field label={t('currency')} hint={t('currencyHint')}>{id => (
              <select id={id} className={inputClass} value={plan.currency || (locale === 'fr' ? 'EUR' : 'GBP')} onChange={e => update(p => updatePlan(p, { currency: e.target.value }))}>
                {Object.keys(CURRENCIES).map(code => <option key={code} value={code}>{code} ({CURRENCIES[code].trim()})</option>)}
              </select>
            )}</Field>
            <Field label={t('bankHolidays')} hint={t('bankHolidaysHint')}>{id => (
              <select id={id} className={inputClass} value={plan.region} onChange={e => update(p => updatePlan(p, { region: e.target.value }))}>
                {Object.keys(HOLIDAY_COUNTRIES).map(code => <option key={code} value={code}>{ctry(code)}</option>)}
              </select>
            )}</Field>
          </>
        )}
      </div>
    </Section>
  )
}

// ------------------------------------------------------------------ display

function DisplaySection() {
  const t = useTranslations('planner.settingsPage')
  const { preference, setPreference } = useTheme()
  const options: ThemePreference[] = ['light', 'dark', 'system']
  return (
    <Section id="display-title" title={t('displayTitle')} intro={t('displayIntro')}>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 p-0 text-[13px] font-semibold">{t('appearance')}</legend>
        <div className="flex flex-wrap gap-2">
          {options.map(o => (
            <label key={o} className={`flex min-h-[44px] cursor-pointer items-center rounded-[10px] px-4 text-[15px] ${preference === o ? 'bg-pl-ink font-semibold text-pl-bg' : 'border border-pl-field'}`}>
              <input type="radio" name="appearance" className="sr-only" checked={preference === o} onChange={() => setPreference(o)} />
              {t(`theme.${o}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <ul className="mb-0 mt-5 flex flex-col gap-2 pl-5 text-sm text-pl-ink2">
        <li>{t('a11yNames')}</li>
        <li>{t('a11yKeyboard')}</li>
        <li>{t('a11yMotion')}</li>
        <li>{t('a11yZoom')}</li>
      </ul>
    </Section>
  )
}

// ------------------------------------------------------------------ account & data

function AccountSection({ plan, locale }: { plan: PlanV2 | null; locale: string }) {
  const t = useTranslations('planner.settingsPage')
  const { user, logout } = useAuth()
  const { replace } = usePlan()
  const [saves, setSaves] = useState(() => listSaves())
  const [sync, setSync] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle')
  const [deleteState, setDeleteState] = useState<'idle' | 'busy' | 'failed'>('idle')

  const exportAll = () => {
    const data = { exportedAt: new Date().toISOString(), current: plan, saved: saves.map(s => ({ name: s.name, plan: loadSave(s.name) })) }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'my-plans.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const syncAll = async () => {
    setSync('busy')
    try {
      for (const s of saves) { const p = loadSave(s.name); if (p) await saveCloudBoard(s.name, p) }
      setSync('done')
    } catch { setSync('failed') }
  }

  const removeAccount = async () => {
    if (!window.confirm(t('deleteAccountConfirm'))) return
    setDeleteState('busy')
    try {
      await deleteAccount()
      logout()
    } catch {
      setDeleteState('failed')
    }
  }

  return (
    <>
      <Section id="account-title" title={t('accountTitle')}>
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-pl-subtle p-3.5">
          <p className="m-0 flex-[1_1_240px] text-sm">{user ? t('signedIn', { email: user.email }) : t('signedOut')}</p>
          <AuthButton variant="dark" />
        </div>
        {user && saves.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={syncAll} disabled={sync === 'busy'}>{t('syncSaves')}</Button>
            {sync === 'done' && <span role="status" className="text-sm font-semibold text-pl-ok">{t('syncDone')}</span>}
            {sync === 'failed' && <span role="alert" className="text-sm font-semibold text-pl-gap">{t('syncFailed')}</span>}
          </div>
        )}
        {user && (
          <div className="mt-4 rounded-xl border border-pl-gap p-3.5">
            <p className="m-0 text-sm text-pl-ink2">{t('deleteAccountHint')}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <Button variant="danger" onClick={removeAccount} disabled={deleteState === 'busy'}>
                {deleteState === 'busy' ? t('deleting') : t('deleteAccount')}
              </Button>
              {deleteState === 'failed' && <span role="alert" className="text-sm font-semibold text-pl-gap">{t('deleteAccountFailed')}</span>}
            </div>
          </div>
        )}
      </Section>
      <Section id="saved-title" title={t('savedTitle')} intro={saves.length ? undefined : t('noSaved')}>
        {saves.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {saves.map(s => (
              <li key={s.name} className="flex items-center gap-2 rounded-xl bg-pl-subtle px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{s.name}</span>
                <Link href={`/${locale}/calendar`} onClick={() => { const p = loadSave(s.name); if (p) saveCurrent(p) }} className="flex min-h-[36px] items-center px-2 text-sm font-semibold text-pl-accent no-underline">{t('open')}</Link>
                <button type="button" aria-label={t('deleteSaved', { name: s.name })} onClick={() => { if (window.confirm(t('deleteSavedConfirm', { name: s.name }))) { deleteSave(s.name); setSaves(listSaves()) } }} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-pl-surface"><Icon name="trash" size={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="data-title" title={t('dataTitle')} intro={t('dataIntro')}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportAll}>{t('export')}</Button>
          {plan && <Button variant="danger" onClick={() => { if (window.confirm(t('deletePlanConfirm'))) replace(null) }}>{t('deletePlan')}</Button>}
        </div>
      </Section>
    </>
  )
}
