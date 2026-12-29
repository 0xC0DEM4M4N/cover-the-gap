'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { HelpRequest, PlanV2, RequestSlot } from '@/lib/plan/types'
import { applyAnswers, cancelRequest, removeRequest, removeWithdrawn, withdrawnSlots } from '@/lib/plan/requests'
import { fmtDate } from '@/lib/plan/format'
import { formatTime } from '@/lib/plan/time'
import { usePlan } from './PlanProvider'
import { Button, Icon } from './ui'

export const slotLabel = (s: Pick<RequestSlot, 'date' | 'start' | 'end'>, locale: string, long = false) =>
  `${fmtDate(s.date, locale, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })}, ${formatTime(s.start)}–${formatTime(s.end)}`

interface Props {
  plan: PlanV2
  locale: string
  checking: boolean
  onCheck: () => void
  onAsk: () => void
  onResend: (r: HelpRequest) => void
  onNotice: (msg: string) => void
}

/** Questions sent to helpers, their answers, and the button that puts a yes in the plan. */
export default function RequestsPanel({ plan, locale, checking, onCheck, onAsk, onResend, onNotice }: Props) {
  const t = useTranslations('planner.ask')
  const { update } = usePlan()
  const [failed, setFailed] = useState<string | null>(null)
  const requests = [...(plan.requests || [])].sort((a, b) => b.sentAt.localeCompare(a.sentAt))

  const add = (r: HelpRequest) => {
    const { added, skipped } = applyAnswers(plan, r.id)
    update(p => applyAnswers(p, r.id).plan)
    onNotice(skipped ? t('addedSome', { added, skipped }) : t('added', { added }))
  }

  const remove = async (r: HelpRequest) => {
    if (!window.confirm(r.answers ? t('removeConfirm', { name: r.helper }) : t('cancelConfirm', { name: r.helper }))) return
    setFailed(null)
    try {
      await cancelRequest(r)
      update(p => removeRequest(p, r.id))
    } catch {
      setFailed(r.id)
    }
  }

  return (
    <section className="pl-card p-5" aria-labelledby="requests-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="requests-title" className="m-0 text-[15px] font-bold">{t('title')}</h2>
        {requests.length > 0 && <button type="button" onClick={onCheck} disabled={checking} className="min-h-[36px] px-2 text-sm font-semibold text-pl-accent disabled:opacity-60">{checking ? t('checking') : t('check')}</button>}
      </div>
      {requests.length === 0 && <p className="mb-0 mt-1.5 text-sm text-pl-muted">{t('empty')}</p>}
      <div aria-live="polite">
        {requests.length > 0 && (
          <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
            {requests.map(r => {
              const yes = r.answers?.filter(a => a === 'yes').length || 0
              const withdrawn = withdrawnSlots(plan, r)
              const status = !r.answers ? t('waiting') : yes === r.slots.length ? t('saidYes') : yes ? t('saidSome') : t('saidNo')
              return (
                <li key={r.id} className={`rounded-xl p-3 ${yes && !r.addedAt ? 'bg-pl-okbg' : 'bg-pl-subtle'}`}>
                  <p className="m-0 text-sm"><b>{r.helper}</b> · {status}</p>
                  <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0 text-[13px] text-pl-ink2">
                    {r.slots.map((s, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        {r.answers && <Icon name={r.answers[i] === 'yes' ? 'check' : 'close'} size={14} className={`flex-none ${r.answers[i] === 'yes' ? 'text-pl-ok' : 'text-pl-gap'}`} />}
                        <span>{slotLabel(s, locale)}{r.answers && <span className="sr-only">: {r.answers[i] === 'yes' ? t('can') : t('cannot')}</span>}</span>
                      </li>
                    ))}
                  </ul>
                  {r.message && <p className="mb-0 mt-2 text-sm">“{r.message}”</p>}
                  {withdrawn.length > 0 && (
                    <div className="mt-2 rounded-lg bg-pl-gapbg p-2.5 text-sm">
                      <p className="m-0 font-semibold text-pl-gap">{t('withdrawn', { name: r.helper, count: withdrawn.length })}</p>
                      <Button size="sm" variant="gap" className="mt-2" onClick={() => update(p => removeWithdrawn(p, r))}>{t('takeOut')}</Button>
                    </div>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {yes > 0 && !r.addedAt && <Button size="sm" variant="primary" onClick={() => add(r)}>{t('addToPlan')}</Button>}
                    {yes > 0 && r.addedAt && !withdrawn.length && <span className="flex min-h-[36px] items-center text-[13px] font-semibold text-pl-ok">{t('inPlan')}</span>}
                    {!r.answers && <Button size="sm" onClick={() => onResend(r)}>{t('sendAgain')}</Button>}
                    <Button size="sm" variant="ghost" onClick={() => remove(r)} aria-label={r.answers ? t('removeLabel', { name: r.helper }) : t('cancelLabel', { name: r.helper })}>{r.answers ? t('remove') : t('cancel')}</Button>
                  </div>
                  {failed === r.id && <p role="alert" className="mb-0 mt-2 text-sm font-semibold text-pl-gap">{t('failedCancel')}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <Button className="mt-3" onClick={onAsk}><Icon name="hand" size={18} />{t('open')}</Button>
    </section>
  )
}
