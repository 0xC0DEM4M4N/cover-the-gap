/**
 * Share links for v2 plans. Same transport as before (AES-GCM in the browser,
 * ciphertext in KV, key only in the link), so old v1 links keep opening:
 * whatever is loaded goes through toPlanV2().
 */
import { decodeData, decryptData, encryptData, generateEditKey } from '../state'
import { toPlanV2 } from './migrate'
import type { PlanV2 } from './types'

export class ShareError extends Error {}

export async function createShareUrl(plan: PlanV2, opts: { editable?: boolean; base?: string } = {}): Promise<string> {
  const base = opts.base ?? (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '')
  const payload: PlanV2 = { ...plan, lastUpdated: new Date().toISOString() }
  if (opts.editable) payload.editKey = generateEditKey()
  else delete payload.editKey
  // The keys to questions sent to helpers stay with the person who asked.
  delete payload.requests

  const encrypted = await encryptData(payload)
  const resp = await fetch('/store', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ciphertext: encrypted.ciphertext, iv: encrypted.iv }),
  })
  // No unencrypted fallback: if the upload fails we say so rather than
  // putting the whole plan in the link in plain text.
  if (!resp.ok) throw new ShareError(`Share upload failed (${resp.status})`)
  const { id } = (await resp.json()) as { id: string }
  const edit = opts.editable && payload.editKey ? '?edit=' + encodeURIComponent(payload.editKey) : ''
  return `${base}${edit}#s:${id}:${encrypted.key}`
}

export interface LoadedShare {
  plan: PlanV2
  /** True unless the link carried a matching edit key. */
  readOnly: boolean
}

/** Read a plan from a share link's hash (#s:id:key, or the legacy #base64 form). */
export async function loadShareFromHash(hash: string, search = ''): Promise<LoadedShare | null> {
  const h = hash.startsWith('#') ? hash.slice(1) : hash
  if (!h) return null
  let raw: unknown = null
  if (h.startsWith('s:')) {
    const [, id, key] = h.split(':')
    if (!id || !key) return null
    const resp = await fetch(`/load?id=${encodeURIComponent(id)}`)
    if (!resp.ok) return null
    const stored = (await resp.json()) as { ciphertext: string; iv: string }
    raw = await decryptData(stored.ciphertext, stored.iv, key)
  } else {
    try {
      raw = decodeData(h)
    } catch {
      return null
    }
  }
  if (!raw || typeof raw !== 'object') return null
  const plan = toPlanV2(raw)
  const editParam = new URLSearchParams(search).get('edit')
  const readOnly = !(plan.editKey && editParam && plan.editKey === editParam)
  return { plan, readOnly }
}

/** Accept a full share URL (as pasted into "import from link"). */
export async function loadShareFromUrl(url: string): Promise<LoadedShare | null> {
  try {
    const u = new URL(url)
    return await loadShareFromHash(u.hash, u.search)
  } catch {
    return loadShareFromHash(url)
  }
}
