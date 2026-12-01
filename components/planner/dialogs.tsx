'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { PlanV2 } from '@/lib/plan/types'
import { createShareUrl } from '@/lib/plan/share'
import { listSaves, writeSave } from '@/lib/plan/storage'
import { saveCloudBoard } from '@/lib/cloud-boards'
import { copyToClipboard, isMobilePhone, shareViaEmail, shareViaSMS, shareViaWhatsApp } from '@/lib/share'
import { useAuth } from '@/components/AuthProvider'
import { Button, Dialog, Field, Icon, inputClass } from './ui'

export function ShareDialog({ plan, canEdit, onClose }: { plan: PlanV2; canEdit: boolean; onClose: () => void }) {
  const t = useTranslations('modals.shareCalendar')
  const ct = useTranslations('common')
  const pt = useTranslations('planner')
  const [editable, setEditable] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const title = plan.name || t('fallbackTitle')

  useEffect(() => {
    let cancelled = false
    setUrl(null)
    setFailed(false)
    createShareUrl(plan, { editable: canEdit && editable })
      .then(u => { if (!cancelled) setUrl(u) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [plan, editable, canEdit])

  const copy = async () => {
    if (!url) return
    try { await copyToClipboard(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* ignore */ }
  }

  return (
    <Dialog title={t('title')} onClose={onClose} footer={<Button variant="primary" onClick={onClose}>{ct('done')}</Button>}>
      <fieldset className="m-0 mb-4 border-0 p-0">
        <legend className="mb-2 p-0 text-[13px] font-semibold">{pt('linkLets')}</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {[false, true].map(v => (
            <label key={String(v)} className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] px-3 text-sm font-semibold ${editable === v ? 'bg-pl-ink text-pl-bg' : 'border border-pl-field'} ${v && !canEdit ? 'cursor-not-allowed opacity-50' : ''}`}>
              <input type="radio" name="share-mode" className="sr-only" checked={editable === v} disabled={v && !canEdit} onChange={() => setEditable(v)} />
              {v ? pt('linkEdit') : pt('linkView')}
            </label>
          ))}
        </div>
        <p className="mb-0 mt-2 text-xs text-pl-muted">{canEdit ? (editable ? t('editableHint') : t('readOnlyHint')) : t('readOnlyBoardHint')}</p>
      </fieldset>

      {failed ? (
        <p role="alert" className="m-0 text-sm font-semibold text-pl-gap">{pt('shareFailed')}</p>
      ) : !url ? (
        <p className="m-0 py-6 text-center text-sm text-pl-muted" aria-live="polite">{t('loading')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <label className="sr-only" htmlFor="share-url">{pt('shareLink')}</label>
          <input id="share-url" readOnly value={url} onFocus={e => e.currentTarget.select()} className={`${inputClass} text-[13px]`} />
          <Button variant="primary" onClick={copy}><Icon name={copied ? 'check' : 'share'} size={18} />{copied ? ct('copied') : ct('copyLink')}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => shareViaEmail(t('emailSubject', { title }), t('emailBody', { title, url }))}>{t('email')}</Button>
            <Button onClick={() => shareViaWhatsApp(t('whatsappText', { title, url }))}>{t('whatsapp')}</Button>
            {isMobilePhone() && <Button onClick={() => shareViaSMS(t('smsText', { title, url }))}>{t('sms')}</Button>}
          </div>
          <p className="m-0 mt-1 text-xs text-pl-muted">{pt('shareExpiry')}</p>
        </div>
      )}
    </Dialog>
  )
}

export function SaveDialog({ plan, onSaved, onClose }: { plan: PlanV2; onSaved: (name: string, where: 'cloud' | 'local') => void; onClose: () => void }) {
  const t = useTranslations('planner')
  const ct = useTranslations('common')
  const { user } = useAuth()
  const [name, setName] = useState(plan.savedName || plan.name || '')
  const [busy, setBusy] = useState(false)
  const exists = listSaves().some(s => s.name === name.trim()) && name.trim() !== plan.savedName

  const save = async () => {
    const n = name.trim()
    if (!n) return
    setBusy(true)
    const toSave = { ...plan, savedName: n, name: plan.name || n }
    writeSave(n, toSave)
    let where: 'cloud' | 'local' = 'local'
    if (user) {
      try { await saveCloudBoard(n, toSave); where = 'cloud' } catch { /* kept locally */ }
    }
    setBusy(false)
    onSaved(n, where)
  }

  return (
    <Dialog title={t('saveTitle')} onClose={onClose} footer={<>
      <Button onClick={onClose}>{ct('cancel')}</Button>
      <Button variant="primary" onClick={save} disabled={!name.trim() || busy}>{busy ? ct('loading') : ct('save')}</Button>
    </>}>
      <form onSubmit={e => { e.preventDefault(); save() }} className="flex flex-col gap-3">
        <Field label={t('saveName')} hint={exists ? t('saveOverwrite') : user ? t('saveCloudHint') : t('saveLocalHint')}>
          {id => <input id={id} className={inputClass} value={name} onChange={e => setName(e.target.value)} autoFocus />}
        </Field>
      </form>
    </Dialog>
  )
}
