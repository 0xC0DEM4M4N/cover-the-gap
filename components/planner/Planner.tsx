'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import LocaleSwitcher from '@/components/LocaleSwitcher'
import { useTheme } from '@/components/ThemeProvider'
import type { PlanV2 } from '@/lib/plan/types'
import { planSummary } from '@/lib/plan/coverage'
import { formatDuration, formatTime } from '@/lib/plan/time'
import { fmtDate, formatMoney, monthStart, rangeLabel, toDate, toISO, weekStart } from '@/lib/plan/format'
import { usePlan } from './PlanProvider'
import { usePlannerView, type ViewMode } from './usePlannerView'
import WeekView from './WeekView'
import MonthView, { personName } from './MonthView'
import ListView from './ListView'
import PhoneDayView from './PhoneDayView'
import DayPanel from './DayPanel'
import MultiDayPanel from './MultiDayPanel'
import type { Selection, SelectMods } from './usePlannerView'
import ActivitiesPanel from './ActivitiesPanel'
import LeavePanel from './LeavePanel'
import RequestsPanel from './RequestsPanel'
import RemindersPanel from './RemindersPanel'
import AskDialog, { type AskFor } from './AskDialog'
import CalendarDialog from './CalendarDialog'
import StartScreen from './StartScreen'
import { SaveDialog, ShareDialog } from './dialogs'
import { Button, Icon, PersonDot } from './ui'
import BrandMark from '@/components/BrandMark'
import { fetchAnswers, mergeAnswers } from '@/lib/plan/requests'
import { personColor } from '@/lib/plan/people'
import { textOn } from '@/lib/plan/color'

export default function Planner({ locale }: { locale: string }) {
  const { plan, status, mode } = usePlan()
  const t = useTranslations('planner')
  if (status === 'loading') return <div className="pl-page min-h-screen" aria-busy="true" />
  return (
    <div className="pl-page min-h-screen">
      <a href="#main" className="pl-skip">{t('skipToPlan')}</a>
      {plan ? <Board plan={plan} locale={locale} /> : mode !== 'demo' && <><TopBar locale={locale} /><StartScreen locale={locale} /></>}
    </div>
  )
}

function TopBar({ locale, plan, onSave, onShare, onNew }: { locale: string; plan?: PlanV2; onSave?: () => void; onShare?: () => void; onNew?: () => void }) {
  const t = useTranslations('planner')
  const { theme, toggleTheme } = useTheme()
  const { mode, readOnly } = usePlan()
  const status = mode === 'demo' ? t('statusDemo') : readOnly ? t('statusShared') : t('statusLocal')
  return (
    <header className="pl-glass sticky top-0 z-30 rounded-none no-print" style={{ boxShadow: 'none' }}>
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-display text-lg font-bold text-pl-ink no-underline" aria-label={t('home')}>
          <BrandMark size={32} />
        </Link>
        <div className="min-w-0 flex-[1_1_220px]">
          {plan ? (
            <>
              <h1 className="m-0 truncate font-display text-xl font-bold">{plan.name || t('defaultPlanName')}</h1>
              <p className="m-0 truncate text-[13px] text-pl-muted">
                {rangeLabel(plan.startDate, plan.endDate, locale)} · {t('dayHours', { from: formatTime(plan.day.start), until: formatTime(plan.day.end) })} · {status}
              </p>
            </>
          ) : <span className="font-display text-xl font-bold">{t('appName')}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={toggleTheme} aria-pressed={theme === 'dark'} className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-pl-field bg-pl-surface px-3 text-sm">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} /><span className="max-sm:sr-only">{t('darkMode')}</span>
          </button>
          <LocaleSwitcher className="min-h-[44px] rounded-[10px] border border-pl-field bg-pl-surface px-2 text-sm font-semibold text-pl-ink" />
          {plan && mode !== 'demo' && (
            <>
              <Link href={`/${locale}/settings`} className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-pl-field bg-pl-surface px-3 text-sm text-pl-ink no-underline">
                <Icon name="settings" size={18} /><span className="max-md:sr-only">{t('settings')}</span>
              </Link>
              {onNew && !readOnly && <Button onClick={onNew} className="hidden lg:inline-flex">{t('newPlan')}</Button>}
              {onSave && <Button onClick={onSave}><Icon name="save" size={18} /><span className="max-sm:sr-only">{readOnly ? t('keepCopy') : t('save')}</span></Button>}
            </>
          )}
          {plan && <Button onClick={() => window.print()} className="hidden md:inline-flex"><Icon name="print" size={18} /><span className="sr-only">{t('print')}</span></Button>}
          {plan && onShare && <Button variant="primary" onClick={onShare}><Icon name="share" size={18} />{t('share')}</Button>}
        </div>
      </div>
    </header>
  )
}

function Board({ plan, locale }: { plan: PlanV2; locale: string }) {
  const t = useTranslations('planner')
  const { mode, readOnly, keepCopy, replace, update } = usePlan()
  const v = usePlannerView(plan, plan.savedName || plan.name || 'current')
  // Shift/ctrl-click picks several days; not in read-only plans.
  const onSelect = (sel: Selection, mods?: SelectMods, opts?: { wholeDay?: boolean }) => v.select(sel, readOnly ? undefined : mods, opts)
  const [dialog, setDialog] = useState<'share' | 'save' | 'calendar' | null>(null)
  const [ask, setAsk] = useState<AskFor | null>(null)
  const canAsk = mode === 'local' && !readOnly
  const [notice, setNotice] = useState<string | null>(null)
  const [phoneDay, setPhoneDay] = useState<string | null>(null)
  const ids = v.visiblePeople.map(p => p.id)

  const whole = useMemo(() => planSummary(plan, { personIds: ids }), [plan, ids.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const range = useMemo(() => {
    if (v.view === 'month') {
      const from = monthStart(v.anchor)
      const end = new Date(toDate(from).getFullYear(), toDate(from).getMonth() + 1, 0)
      const to = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
      return { from, to }
    }
    return { from: v.weekDates[0], to: v.weekDates[v.weekDates.length - 1] }
  }, [v.view, v.anchor, v.weekDates])
  const inView = useMemo(() => planSummary(plan, { personIds: ids, from: range.from, to: range.to }), [plan, ids.join(','), range]) // eslint-disable-line react-hooks/exhaustive-deps
  const bankDays = Object.keys(plan.locked).filter(d => d >= plan.startDate && d <= plan.endDate).length
  const periodLabel = v.view === 'month' ? t('thisMonth') : t('thisWeek')
  const perChildDay = inView.daysToCover && ids.length ? inView.cost.total / inView.daysToCover / ids.length : 0

  const navLabel = v.view === 'month'
    ? fmtDate(v.anchor, locale, { month: 'long', year: 'numeric' })
    : v.view === 'week' ? t('weekOf', { date: fmtDate(weekStart(v.anchor), locale, { day: 'numeric', month: 'long' }) })
      : rangeLabel(plan.startDate, plan.endDate, locale)

  const phoneSelected = phoneDay && v.weekDates.includes(phoneDay) ? phoneDay : v.selection && v.weekDates.includes(v.selection.date) ? v.selection.date : v.weekDates[0]

  const views: { id: ViewMode; label: string; icon: string }[] = [
    { id: 'week', label: t('viewWeek'), icon: 'calendar' },
    { id: 'month', label: t('viewMonth'), icon: 'calendar' },
    { id: 'list', label: t('viewList'), icon: 'list' },
  ]

  // Look for helpers' answers when the plan opens and whenever the person comes back to it.
  const [checking, setChecking] = useState(false)
  const checkAnswers = async () => {
    const today = toISO(new Date())
    const open = (plan.requests || []).filter(r => r.slots.some(s => s.date >= today))
    if (!open.length) return
    setChecking(true)
    const changed = await fetchAnswers(open)
    setChecking(false)
    if (changed.length) update(p => mergeAnswers(p, changed))
  }
  const requestIds = canAsk ? (plan.requests || []).map(r => r.id).join(',') : ''
  useEffect(() => {
    if (!requestIds) return
    checkAnswers()
    const onShow = () => { if (document.visibilityState === 'visible') checkAnswers() }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [requestIds]) // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (msg: string) => { setNotice(msg); window.setTimeout(() => setNotice(null), 3500) }

  return (
    <>
      <TopBar
        locale={locale}
        plan={plan}
        onShare={() => setDialog('share')}
        onSave={readOnly ? () => { keepCopy(); flash(t('copyKept')) } : () => setDialog('save')}
        onNew={() => { if (window.confirm(t('newPlanConfirm'))) replace(null) }}
      />

      {(mode === 'demo' || readOnly) && (
        <section aria-label={mode === 'demo' ? t('demoBanner') : t('sharedBanner')} className="mx-auto mt-4 max-w-[1400px] px-4 sm:px-6 no-print">
          <div className="pl-glass flex flex-wrap items-center justify-between gap-3 rounded-[18px] px-4 py-3">
            <p className="m-0 text-sm font-semibold">{mode === 'demo' ? t('demoBanner') : t('sharedBanner')}</p>
            {mode === 'demo'
              ? <Link href={`/${locale}/calendar`} className="flex min-h-[40px] items-center rounded-[10px] bg-pl-accent px-4 text-sm font-semibold text-pl-onaccent no-underline">{t('startOwn')}</Link>
              : <Button variant="primary" size="sm" onClick={() => { keepCopy(); flash(t('copyKept')) }}>{t('keepCopy')}</Button>}
          </div>
        </section>
      )}

      <main id="main" tabIndex={-1} className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 sm:px-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={t('summary')} role="region">
          <div className={`${whole.uncoveredMinutes ? 'pl-glass-gap' : 'pl-glass'} rounded-[22px] px-4 py-3.5 sm:px-5`}>
            <div className={`text-[13px] font-semibold ${whole.uncoveredMinutes ? 'text-pl-gap' : 'text-pl-ok'}`}>{t('uncovered')}</div>
            <div className={`font-display text-2xl font-bold sm:text-[30px] ${whole.uncoveredMinutes ? 'text-pl-gap' : 'text-pl-ok'}`}>{whole.uncoveredMinutes ? formatDuration(whole.uncoveredMinutes) : t('allCovered')}</div>
            <div className="text-[13px] text-pl-muted">{whole.uncoveredMinutes ? t('gapDays', { days: whole.daysWithGaps, inView: inView.daysWithGaps, period: periodLabel }) : t('noGaps')}</div>
          </div>
          <div className="pl-glass rounded-[22px] px-4 py-3.5 sm:px-5">
            <div className="text-[13px] font-semibold text-pl-muted">{t('totalCost')}</div>
            <div className="font-display text-2xl font-bold sm:text-[30px]">{formatMoney(whole.cost.total, plan, locale)}</div>
            <div className="truncate text-[13px] text-pl-muted">{v.visiblePeople.length > 1 ? v.visiblePeople.map(p => `${personName(plan, p.id, t)} ${formatMoney(whole.cost.byPerson[p.id] || 0, plan, locale)}`).join(' · ') : t('wholePlan')}</div>
          </div>
          <div className="pl-glass rounded-[22px] px-4 py-3.5 sm:px-5">
            <div className="text-[13px] font-semibold text-pl-muted">{v.view === 'list' ? t('averagePerDay') : v.view === 'month' ? t('thisMonthTitle') : t('thisWeekTitle')}</div>
            <div className="font-display text-2xl font-bold sm:text-[30px]">{formatMoney(v.view === 'list' ? whole.averagePerDay : inView.cost.total, plan, locale)}</div>
            <div className="text-[13px] text-pl-muted">{v.view === 'list' ? t('acrossDays', { days: whole.daysToCover }) : t('perChildDay', { amount: formatMoney(Math.round(perChildDay), plan, locale) })}</div>
          </div>
          <div className="pl-glass rounded-[22px] px-4 py-3.5 sm:px-5">
            <div className="text-[13px] font-semibold text-pl-muted">{t('daysToCover')}</div>
            <div className="font-display text-2xl font-bold sm:text-[30px]">{whole.daysToCover}</div>
            <div className="text-[13px] text-pl-muted">{t('bankHolidays', { count: bankDays })}</div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="pl-glass mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-3 py-2.5 no-print">
          <div className="flex items-center gap-1.5">
            {v.view !== 'list' && <button type="button" onClick={() => v.step(-1)} disabled={!v.canPrev} aria-label={v.view === 'month' ? t('prevMonth') : t('prevWeek')} className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-pl-field bg-pl-surface disabled:opacity-40"><Icon name="chevronLeft" /></button>}
            <div className="min-w-[150px] px-2 text-center text-[15px] font-semibold" aria-live="polite">{navLabel}</div>
            {v.view !== 'list' && <button type="button" onClick={() => v.step(1)} disabled={!v.canNext} aria-label={v.view === 'month' ? t('nextMonth') : t('nextWeek')} className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-pl-field bg-pl-surface disabled:opacity-40"><Icon name="chevronRight" /></button>}
          </div>
          <div role="group" aria-label={t('view')} className="flex rounded-xl bg-pl-subtle p-1">
            {views.map(x => (
              <button key={x.id} type="button" aria-pressed={v.view === x.id} onClick={() => v.setView(x.id)}
                className={`min-h-[38px] rounded-[9px] px-3.5 text-sm font-semibold ${v.view === x.id ? 'bg-pl-surface text-pl-ink shadow-sm' : 'text-pl-muted hover:text-pl-ink'}`}>{x.label}</button>
            ))}
          </div>
          {plan.people.length > 1 && (
            <div role="group" aria-label={t('showChildren')} className="flex flex-wrap items-center gap-2">
              {plan.people.map(p => {
                const on = !v.hidden.includes(p.id)
                const n = personName(plan, p.id, t)
                return (
                  <button key={p.id} type="button" aria-pressed={on} onClick={() => v.togglePerson(p.id)} aria-label={on ? t('hidePerson', { name: n }) : t('showPerson', { name: n })}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border border-dashed px-3.5 text-sm font-semibold ${on ? 'border-transparent' : 'border-pl-field text-pl-muted'}`}
                    style={on ? { background: personColor(plan, p.id), color: textOn(personColor(plan, p.id)) } : undefined}>
                    <span className="flex h-4 w-4 flex-none items-center justify-center">{on ? <Icon name="check" size={16} /> : <PersonDot color={personColor(plan, p.id)} />}</span>{n}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Board + side panels */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(290px,330px)] lg:grid-rows-[auto_1fr]">
          <div className="min-w-0">
            {v.view === 'week' && (
              <>
                <div className="pl-card hidden p-4 md:block"><WeekView plan={plan} dates={v.weekDates} people={v.visiblePeople} selection={v.selection} onSelect={onSelect} isSelected={v.isSelected} multi={v.isMulti} locale={locale} /></div>
                <div className="md:hidden">
                  <PhoneDayView plan={plan} dates={v.weekDates} day={phoneSelected} people={v.visiblePeople} selection={v.selection} onDay={d => setPhoneDay(d)} onSelect={onSelect} isSelected={v.isSelected} multi={v.isMulti} locale={locale} />
                </div>
              </>
            )}
            {v.view === 'month' && <div className="pl-card p-4"><MonthView plan={plan} anchor={v.anchor} people={v.visiblePeople} selection={v.selection} onSelect={onSelect} isSelected={v.isSelected} multi={v.isMulti} locale={locale} /></div>}
            {v.view === 'list' && <ListView plan={plan} dates={v.allDates} people={v.visiblePeople} selection={v.selection} onSelect={onSelect} isSelected={v.isSelected} multi={v.isMulti} locale={locale} />}
            {!v.selection && <p className="mb-0 mt-3 text-sm text-pl-muted no-print">{readOnly ? t('hintReadOnly') : t('hintSelect')}</p>}
          </div>
          <aside className="flex min-w-0 flex-col gap-5 no-print lg:row-span-2" aria-label={t('details')}>
            {v.selection && v.isMulti && (
              <MultiDayPanel plan={plan} cells={v.selectedCells} locale={locale}
                touchMode={v.multiMode} onClose={() => v.endMulti()} />
            )}
            {v.selection && !v.isMulti && (
              <DayPanel plan={plan} selection={v.selection} locale={locale} onClose={() => v.select(null)}
                onSelectSeveral={readOnly ? undefined : v.startMulti}
                onAsk={canAsk ? slot => setAsk({ slot }) : undefined}
                weekDates={v.weekDates.length ? v.weekDates : [v.selection.date]} />
            )}
            <ActivitiesPanel plan={plan} minutesInView={inView.minutesByActivity} locale={locale} inDemo={mode === 'demo'} />
          </aside>
          {/* Under the board on wide screens; after the day's details on phones. */}
          <div className="grid min-w-0 items-start gap-5 no-print [grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))]">
            {canAsk && <RequestsPanel plan={plan} locale={locale} checking={checking} onCheck={checkAnswers} onAsk={() => setAsk({})} onResend={request => setAsk({ request })} onNotice={flash} />}
            <LeavePanel plan={plan} locale={locale} canManage={canAsk} />
            <RemindersPanel plan={plan} locale={locale} canManage={canAsk} canTick={!readOnly} onCalendar={() => setDialog('calendar')} />
          </div>
        </div>
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {notice && <div className="pl-card pointer-events-auto px-5 py-3 text-sm font-semibold">{notice}</div>}
      </div>

      {ask && <AskDialog plan={plan} ask={ask} locale={locale} onClose={() => setAsk(null)} />}
      {dialog === 'calendar' && <CalendarDialog plan={plan} onClose={() => setDialog(null)} />}
      {dialog === 'share' && <ShareDialog plan={plan} canEdit={!readOnly && mode !== 'demo'} onClose={() => setDialog(null)} />}
      {dialog === 'save' && (
        <SaveDialog plan={plan} onClose={() => setDialog(null)} onSaved={(name, where) => {
          setDialog(null)
          update(p => ({ ...p, savedName: name, name: p.name || name }))
          flash(where === 'cloud' ? t('savedCloud', { name }) : t('savedLocal', { name }))
        }} />
      )}
    </>
  )
}

