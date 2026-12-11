'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button, Dialog, Field, inputClass } from '@/components/planner/ui'
import { MIN_AGE, ageBlocked, checkBirthYear, recordAge } from '@/lib/age'

/**
 * One neutral question before an account is used: the birth year, empty, with
 * no hint at the answer. Passing stores a flag on this device; failing blocks
 * sign-in on this device for a day. The year is never kept.
 */
export default function AgeGate({ onPass, onFail, onCancel }: { onPass: () => void; onFail: () => void; onCancel: () => void }) {
  const t = useTranslations('age')
  const [year, setYear] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(() => ageBlocked())

  const submit = () => {
    const result = checkBirthYear(Number(year.trim()))
    if (result === 'invalid') { setError(t('invalid')); return }
    recordAge(result)
    if (result === 'ok') onPass()
    else { setBlocked(true); onFail() }
  }

  if (blocked) {
    return (
      <Dialog title={t('blockedTitle')} onClose={onCancel} footer={<Button variant="primary" onClick={onCancel}>{t('close')}</Button>}>
        <p className="m-0 text-[15px] leading-relaxed">{t('blocked', { age: MIN_AGE })}</p>
      </Dialog>
    )
  }

  return (
    <Dialog title={t('title')} onClose={onCancel} footer={<><Button onClick={onCancel}>{t('cancel')}</Button><Button variant="primary" onClick={submit}>{t('continue')}</Button></>}>
      <form onSubmit={e => { e.preventDefault(); submit() }} className="flex flex-col gap-3">
        <Field label={t('question')} hint={t('hint', { age: MIN_AGE })}>{id => (
          <input
            id={id}
            className={inputClass}
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            value={year}
            onChange={e => { setYear(e.target.value.replace(/\D/g, '')); setError(null) }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'age-error' : undefined}
          />
        )}</Field>
        {error && <p id="age-error" role="alert" className="m-0 text-sm font-semibold text-pl-gap">{error}</p>}
      </form>
    </Dialog>
  )
}
