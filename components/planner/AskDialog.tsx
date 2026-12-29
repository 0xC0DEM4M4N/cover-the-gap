'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { HelpRequest, PlanV2, RequestSlot } from '@/lib/plan/types'
import { addRequest, gapSlots, requestUrl, sendRequest } from '@/lib/plan/requests'
import { formatTime, parseTime } from '@/lib/plan/time'
import { toISO } from '@/lib/plan/format'
import { copyToClipboard, isMobilePhone, shareViaEmail, shareViaSMS, shareViaWhatsApp } from '@/lib/share'
import { usePlan } from './PlanProvider'
import { personName } from './MonthView'
import { slotLabel } from './RequestsPanel'
import { Button, Dialog, Field, Icon, inputClass } from './ui'

/** Start from a gap, from nothing, or show the link of a question already sent. */
export interface AskFor {
  slot?: { date: string; start: number; end: number }
  request?: HelpRequest
}

const NAME_KEY = 'covered.myName'
const slotKey = (s: Pick<RequestSlot, 'date' | 'start' | 'end'>) => `${s.date}|${s.start}|${s.end}`

export default function AskDialog({ plan, ask, locale, onClose }: { plan: PlanV2; ask: AskFor; locale: string; onClose: () => void }) {
  const t = useTranslations('planner.ask')
  const pt = useTranslations('planner')
  const ct = useTranslations('common')
  const { update } = usePlan()
  const gaps = useMemo(() => gapSlots(plan, toISO(new Date())), [plan])
  const [helper, setHelper] = useState('')
  const [from, setFrom] = useState(() => { try { return localStorage.getItem(NAME_KEY) || '' } catch { return '' } })
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState<string[]>(ask.slot ? [slotKey(ask.slot)] : [])
  const [start, setStart] = useState(ask.slot ? formatTime(ask.slot.start) : '')
  const [end, setEnd] = useState(ask.slot ? formatTime(ask.slot.end) : '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<HelpRequest | null>(ask.request || null)
  const [copied, setCopied] = useState(false)

  const one = picked.length === 1 ? gaps.find(g => slotKey(g) === picked[0]) : undefined
  const toggle = (g: RequestSlot) => {
    const k = slotKey(g)
    const next = picked.includes(k) ? picked.filter(x => x !== k) : [...picked, k]
    setPicked(next)
    const single = next.length === 1 ? gaps.find(x => slotKey(x) === next[0]) : undefined
    if (single) { setStart(formatTime(single.start)); setEnd(formatTime(single.end)) }
  }

  const send = async () => {
    setError(null)
    if (!helper.trim()) { setError(t('errorHelper')); return }
    if (!from.trim()) { setError(t('errorFrom')); return }
    let slots = gaps.filter(g => picked.includes(slotKey(g)))
    if (!slots.length) { setError(t('errorSlots')); return }
    if (slots.length === 1) {
      const s = parseTime(start), e = parseTime(end)
      if (s == null || e == null || e <= s) { setError(pt('errorTimes')); return }
      slots = [{ ...slots[0], start: s, end: e }]
    }
    setBusy(true)
    try {
      const req = await sendRequest({
        from: from.trim(), helper: helper.trim(), ...(note.trim() ? { note: note.trim() } : {}),
        slots: slots.map(s => ({ date: s.date, start: s.start, end: s.end, children: s.personIds.map(id => personName(plan, id, pt)) })),
      }, slots)
      try { localStorage.setItem(NAME_KEY, from.trim()) } catch { /* not important */ }
      update(p => addRequest(p, req))
      setSent(req)
    } catch {
      setError(t('errorSend'))
    }
    setBusy(false)
  }

  if (sent) {
    const url = requestUrl(sent, locale)
    const text = t('messageText', { name: sent.helper, url })
    return (
      <Dialog key="sent" title={t('sendTitle', { name: sent.helper })} onClose={onClose} footer={<Button onClick={onClose}>{ct('done')}</Button>}>
        <p className="m-0 mb-4 text-sm text-pl-ink2">{t('sendIntro', { name: sent.helper })}</p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" onClick={() => shareViaWhatsApp(text)}>{t('whatsapp')}</Button>
          <div className="grid grid-cols-2 gap-2">
            {isMobilePhone() && <Button onClick={() => shareViaSMS(text)}>{t('sms')}</Button>}
            <Button onClick={() => shareViaEmail(t('emailSubject'), text)}>{t('email')}</Button>
            <Button onClick={async () => { try { await copyToClipboard(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the field below can be copied by hand */ } }}>{copied ? ct('copied') : ct('copyLink')}</Button>
          </div>
          <label className="sr-only" htmlFor="ask-url">{t('link')}</label>
          <input id="ask-url" readOnly value={url} onFocus={e => e.currentTarget.select()} className={`${inputClass} text-[13px]`} />
        </div>
        <p className="mb-0 mt-3 text-xs text-pl-muted">{t('linkNote')}</p>
      </Dialog>
    )
  }

  return (
    <Dialog key="form" title={t('dialogTitle')} onClose={onClose} footer={<>
      <Button onClick={onClose}>{ct('cancel')}</Button>
      <Button variant="primary" onClick={send} disabled={busy || !gaps.length}>{busy ? ct('loading') : t('makeLink')}</Button>
    </>}>
      {!gaps.length ? <p className="m-0 text-sm">{t('noGaps')}</p> : (
        <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); send() }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('helper')}>{id => <input id={id} className={inputClass} value={helper} maxLength={60} placeholder={t('helperPlaceholder')} onChange={e => setHelper(e.target.value)} />}</Field>
            <Field label={t('from')}>{id => <input id={id} className={inputClass} value={from} maxLength={60} autoComplete="given-name" onChange={e => setFrom(e.target.value)} />}</Field>
          </div>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1.5 p-0 text-[13px] font-semibold">{t('which')}</legend>
            <div className="flex max-h-[232px] flex-col gap-1 overflow-y-auto rounded-xl bg-pl-subtle p-2">
              {gaps.map(g => (
                <label key={slotKey(g)} className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-pl-surface">
                  <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--pl-accent)]" checked={picked.includes(slotKey(g))} onChange={() => toggle(g)} />
                  <span><b className="font-semibold">{slotLabel(g, locale)}</b> · {g.personIds.map(id => personName(plan, id, pt)).join(', ')}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {one && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={pt('from')}>{id => <input id={id} type="time" step={900} className={inputClass} value={start} onChange={e => setStart(e.target.value)} />}</Field>
              <Field label={pt('until')}>{id => <input id={id} type="time" step={900} className={inputClass} value={end} onChange={e => setEnd(e.target.value)} />}</Field>
            </div>
          )}
          <Field label={t('note')}>{id => <textarea id={id} rows={2} maxLength={500} className={`${inputClass} py-2.5`} value={note} placeholder={t('notePlaceholder')} onChange={e => setNote(e.target.value)} />}</Field>
          {error && <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
          <p className="m-0 text-xs text-pl-muted">{t('privacy')}</p>
        </form>
      )}
    </Dialog>
  )
}
