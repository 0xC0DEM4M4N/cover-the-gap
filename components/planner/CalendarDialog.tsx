'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { PlanV2 } from '@/lib/plan/types'
import { buildIcs, downloadIcs, planEvents, type Alert } from '@/lib/plan/ics'
import { personName } from './MonthView'
import { Button, Dialog, Field, Icon, inputClass } from './ui'

/** Choose what goes in the calendar file, then download it. */
export default function CalendarDialog({ plan, onClose }: { plan: PlanV2; onClose: () => void }) {
  const t = useTranslations('planner.reminders')
  const pt = useTranslations('planner')
  const ct = useTranslations('common')
  const [who, setWho] = useState(plan.people.map(p => p.id))
  const [alert, setAlert] = useState<Alert>('evening')
  const [gaps, setGaps] = useState(true)
  const [done, setDone] = useState(false)

  const events = planEvents(plan, { personIds: who, includeGaps: gaps, alert, nameOf: id => personName(plan, id, pt), gapTitle: names => t('gapTitle', { names }) })
  const save = () => {
    const name = plan.name || pt('defaultPlanName')
    downloadIcs(buildIcs(events, name), `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'plan'}.ics`)
    setDone(true)
  }

  return (
    <Dialog title={t('toCalendar')} onClose={onClose} footer={<>
      <Button onClick={onClose}>{done ? ct('done') : ct('cancel')}</Button>
      <Button variant="primary" onClick={save} disabled={!events.length}><Icon name="calendar" size={18} />{t('download')}</Button>
    </>}>
      <div className="flex flex-col gap-4">
        {plan.people.length > 1 && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1 p-0 text-[13px] font-semibold">{t('who')}</legend>
            {plan.people.map(p => (
              <label key={p.id} className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px]">
                <input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={who.includes(p.id)} onChange={e => setWho(e.target.checked ? [...who, p.id] : who.filter(x => x !== p.id))} />
                {personName(plan, p.id, pt)}
              </label>
            ))}
          </fieldset>
        )}
        <Field label={t('alert')} hint={t('alertHint')}>{id => (
          <select id={id} className={inputClass} value={alert} onChange={e => setAlert(e.target.value as Alert)}>
            {(['evening', 'hour', 'none'] as const).map(a => <option key={a} value={a}>{t(`alerts.${a}`)}</option>)}
          </select>
        )}</Field>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px]">
          <input type="checkbox" className="h-5 w-5 accent-[var(--pl-accent)]" checked={gaps} onChange={e => setGaps(e.target.checked)} />{t('includeGaps')}
        </label>
        <p role="status" className={`m-0 text-sm ${done ? 'font-semibold text-pl-ok' : 'text-pl-muted'}`}>{done ? t('downloaded') : t('count', { count: events.length })}</p>
        <p className="m-0 text-xs text-pl-muted">{t('copyNote')}</p>
      </div>
    </Dialog>
  )
}
