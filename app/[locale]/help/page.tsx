'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import BrandMark from '@/components/BrandMark'
import { Button, Field, Icon, inputClass } from '@/components/planner/ui'
import { rememberLocale } from '@/lib/i18n'
import { fmtDate } from '@/lib/plan/format'
import { formatTime } from '@/lib/plan/time'
import { buildIcs, downloadIcs } from '@/lib/plan/ics'
import { openRequest, RequestError, sendAnswer, type Question } from '@/lib/plan/requests'

type State = 'loading' | 'ready' | 'gone' | 'offline'

/**
 * Where a helper answers. The link is /help#<id>:<key>; the part after the #
 * never reaches the server. No account, and they see only what they were asked.
 */
export default function HelpPage() {
  const { locale } = useParams() as { locale: string }
  const t = useTranslations('help')
  const [state, setState] = useState<State>('loading')
  const [link, setLink] = useState<{ id: string; key: string } | null>(null)
  const [q, setQ] = useState<Question | null>(null)
  const [answers, setAnswers] = useState<('yes' | 'no' | null)[]>([])
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    const [id, key] = window.location.hash.slice(1).split(':')
    if (!id || !/^[0-9a-f]{64}$/i.test(key || '')) { setState('gone'); return }
    setLink({ id, key })
    setState('loading')
    try {
      const { question, answer } = await openRequest(id, key)
      setQ(question)
      setAnswers(answer ? answer.answers : question.slots.map(() => null))
      setMessage(answer?.message || '')
      setSent(!!answer)
      setState('ready')
    } catch (e) {
      // A 404 is a cancelled or expired question; a network failure is worth another try.
      setState(e instanceof RequestError && e.status !== 404 || e instanceof TypeError ? 'offline' : 'gone')
    }
  }, [])

  useEffect(() => {
    load()
    window.addEventListener('hashchange', load)
    return () => window.removeEventListener('hashchange', load)
  }, [load])

  const submit = async () => {
    if (!link || !q) return
    if (answers.some(a => !a)) { setError(t('errorAll')); return }
    setError(null)
    setBusy(true)
    try {
      await sendAnswer(link.id, link.key, { answers: answers as ('yes' | 'no')[], ...(message.trim() ? { message: message.trim() } : {}) })
      setSent(true)
      setTimeout(() => doneRef.current?.focus(), 0)
    } catch {
      setError(t('errorSend'))
    }
    setBusy(false)
  }

  const yes = q ? q.slots.filter((_, i) => answers[i] === 'yes') : []
  const calendar = () => {
    if (!q || !link) return
    downloadIcs(buildIcs(yes.map(s => ({
      uid: `help-${link.id}-${s.date}-${s.start}`, title: t('eventTitle', { children: s.children.join(', ') }), date: s.date, start: s.start, end: s.end, alerts: [120],
    })), t('eventCalendar')), `${t('file')}.ics`)
  }
  const other = locale === 'fr' ? 'en' : 'fr'
  const when = (s: Question['slots'][number]) => fmtDate(s.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="pl-page min-h-screen text-pl-ink" style={{ backgroundAttachment: 'scroll' }}>
      <a href="#help-main" className="pl-skip">{t('skip')}</a>
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 py-5">
        <Link href={`/${locale}`} className="flex min-h-[44px] items-center gap-2.5 font-display text-xl font-bold text-pl-ink no-underline"><BrandMark size={32} />Covered</Link>
        {/* A full page load, so the part after the # comes along. */}
        <a href={`/${other}/help${link ? `#${link.id}:${link.key}` : ''}`} lang={other} hrefLang={other} onClick={() => rememberLocale(other)} className="flex min-h-[44px] items-center text-[15px] font-semibold text-pl-accent">{other === 'fr' ? 'Français' : 'English'}</a>
      </header>
      <main id="help-main" tabIndex={-1} className="mx-auto max-w-2xl px-4 pb-20 outline-none">
        <div className="pl-card p-6 text-[17px] leading-relaxed sm:p-9" aria-busy={state === 'loading'}>
          {state === 'loading' && <p role="status" className="m-0">{t('loading')}</p>}
          {state === 'gone' && <><h1 className="m-0 font-display text-3xl font-bold">{t('goneTitle')}</h1><p className="mb-0 mt-3">{t('goneText')}</p></>}
          {state === 'offline' && <><h1 className="m-0 font-display text-3xl font-bold">{t('offlineTitle')}</h1><p className="mt-3">{t('offlineText')}</p><Button variant="primary" onClick={load}>{t('retry')}</Button></>}

          {state === 'ready' && q && (sent ? (
            <>
              <h1 ref={doneRef} tabIndex={-1} className="m-0 font-display text-3xl font-bold outline-none sm:text-4xl">{yes.length ? t('thanksYes', { name: q.helper }) : t('thanksNo', { name: q.helper })}</h1>
              <p className="mb-0 mt-3">{t('willSee', { from: q.from })}</p>
              <ul className="m-0 mt-5 flex list-none flex-col gap-2 p-0">
                {q.slots.map((s, i) => (
                  <li key={i} className={`flex items-start gap-3 rounded-xl p-3.5 ${answers[i] === 'yes' ? 'bg-pl-okbg' : 'bg-pl-subtle'}`}>
                    <Icon name={answers[i] === 'yes' ? 'check' : 'close'} className={`mt-1 flex-none ${answers[i] === 'yes' ? 'text-pl-ok' : 'text-pl-muted'}`} />
                    <span><b className="font-semibold">{when(s)}</b>, {formatTime(s.start)}–{formatTime(s.end)}<br />{answers[i] === 'yes' ? t('youCan') : t('youCant')}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                {yes.length > 0 && <Button variant="primary" className="min-h-[52px] text-base" onClick={calendar}><Icon name="calendar" />{t('toCalendar')}</Button>}
                <Button className="min-h-[52px] text-base" onClick={() => setSent(false)}>{t('change')}</Button>
              </div>
            </>
          ) : (
            <form onSubmit={e => { e.preventDefault(); submit() }}>
              <h1 className="m-0 font-display text-3xl font-bold leading-tight sm:text-4xl">{t('title', { name: q.helper, from: q.from })}</h1>
              <p className="mb-0 mt-3">{t('intro', { from: q.from, count: q.slots.length })}</p>
              {q.note && <blockquote className="mx-0 mb-0 mt-4 whitespace-pre-line rounded-xl bg-pl-subtle px-4 py-3">“{q.note}”</blockquote>}
              <div className="mt-6 flex flex-col gap-5">
                {q.slots.map((s, i) => (
                  <fieldset key={i} className="m-0 rounded-2xl border border-pl-field p-4 pt-3">
                    <legend className="sr-only">{when(s)}, {formatTime(s.start)}–{formatTime(s.end)}</legend>
                    <p aria-hidden="true" className="m-0 text-xl font-bold">{when(s)}</p>
                    <p className="m-0">{formatTime(s.start)}–{formatTime(s.end)} · {s.children.join(', ')}</p>
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      {(['yes', 'no'] as const).map(v => {
                        const on = answers[i] === v
                        return (
                          <label key={v} className={`flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-center font-semibold focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-pl-focus ${on ? v === 'yes' ? 'bg-pl-accent text-pl-onaccent' : 'bg-pl-ink text-pl-bg' : 'border border-pl-field hover:bg-pl-subtle'}`}>
                            <input type="radio" name={`slot-${i}`} className="sr-only" checked={on} onChange={() => { setError(null); setAnswers(answers.map((a, j) => (j === i ? v : a))) }} />
                            {on && <Icon name="check" />}{v === 'yes' ? t('yes') : t('no')}
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
              <div className="mt-5">
                <Field label={t('message')}>{id => <textarea id={id} rows={2} maxLength={500} className={`${inputClass} py-3 text-[17px]`} value={message} onChange={e => setMessage(e.target.value)} />}</Field>
              </div>
              {error && <p role="alert" className="mb-0 mt-4 font-semibold text-pl-gap">{error}</p>}
              <Button variant="primary" type="submit" disabled={busy} className="mt-5 min-h-[56px] w-full text-lg">{busy ? t('sending') : t('send')}</Button>
            </form>
          ))}
        </div>
        <p className="mx-2 mt-5 text-sm text-pl-ink2">{t('about')} <Link href={`/${locale}/privacy`} className="font-semibold text-pl-accent underline underline-offset-4">{t('privacy')}</Link></p>
      </main>
    </div>
  )
}
