/**
 * Asking a helper to cover some time. The question is encrypted in this
 * browser; the key travels only in the link's hash, so the server stores
 * something it cannot read. The helper's answer is encrypted with the same key.
 */
import { bytesToHex, decryptData, encryptData, hexToBytes } from '../state'
import { planCoverage } from './coverage'
import { addActivity, clearRange, paintBooking } from './edit'
import type { HelpRequest, PlanV2, RequestSlot } from './types'

/** What the helper sees: names and times for these slots only, never the plan. */
export interface Question {
  from: string
  helper: string
  note?: string
  slots: { date: string; start: number; end: number; children: string[] }[]
}

export interface Answer {
  answers: ('yes' | 'no')[]
  message?: string
}

export class RequestError extends Error {
  constructor(public status: number) { super(`Request failed (${status})`) }
}

const API = '/api/requests'

export async function sha256Hex(text: string): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))
}

/** Proves someone holds the link without telling the server the key. */
export const replyTokenFor = (key: string) => sha256Hex('covered-reply:' + key)

/** Encrypt with an existing key (encryptData always makes a new one). */
async function sealWith(data: unknown, key: string): Promise<{ ciphertext: string; iv: string }> {
  const k = await crypto.subtle.importKey('raw', hexToBytes(key) as BufferSource, { name: 'AES-GCM' }, false, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(data)))
  return { ciphertext: bytesToHex(new Uint8Array(out)), iv: bytesToHex(iv) }
}

async function call(path: string, method: string, body?: unknown): Promise<Response> {
  const r = await fetch(API + path, { method, cache: 'no-store', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
  if (!r.ok) throw new RequestError(r.status)
  return r
}

export function requestUrl(req: Pick<HelpRequest, 'id' | 'key'>, locale: string, origin = window.location.origin): string {
  return `${origin}/${locale}/help#${req.id}:${req.key}`
}

export async function sendRequest(question: Question, slots: RequestSlot[]): Promise<HelpRequest> {
  const sealed = await encryptData(question)
  const ownerToken = bytesToHex(crypto.getRandomValues(new Uint8Array(24)))
  const lastDate = slots.map(s => s.date).sort().pop()
  const r = await call('', 'POST', {
    ciphertext: sealed.ciphertext, iv: sealed.iv, lastDate,
    replyHash: await sha256Hex(await replyTokenFor(sealed.key)),
    ownerHash: await sha256Hex(ownerToken),
  })
  const { id } = (await r.json()) as { id: string }
  return { id, key: sealed.key, ownerToken, helper: question.helper, slots, sentAt: new Date().toISOString() }
}

function cleanAnswer(raw: unknown, slots: number): Answer | null {
  const a = raw as Answer | null
  if (!a || !Array.isArray(a.answers) || a.answers.length !== slots) return null
  if (!a.answers.every(x => x === 'yes' || x === 'no')) return null
  return { answers: a.answers, ...(typeof a.message === 'string' && a.message.trim() ? { message: a.message.trim().slice(0, 500) } : {}) }
}

/** The question and any answer so far, for the helper's page. */
export async function openRequest(id: string, key: string): Promise<{ question: Question; answer: Answer | null }> {
  const r = await call('/' + encodeURIComponent(id), 'GET')
  const data = (await r.json()) as { ciphertext: string; iv: string; reply?: { ciphertext: string; iv: string } }
  const question = (await decryptData(data.ciphertext, data.iv, key)) as Question
  const answer = data.reply ? cleanAnswer(await decryptData(data.reply.ciphertext, data.reply.iv, key).catch(() => null), question.slots.length) : null
  return { question, answer }
}

export async function sendAnswer(id: string, key: string, answer: Answer): Promise<void> {
  await call(`/${encodeURIComponent(id)}/reply`, 'PUT', { ...(await sealWith(answer, key)), token: await replyTokenFor(key) })
}

export async function cancelRequest(req: HelpRequest): Promise<void> {
  try {
    await call('/' + encodeURIComponent(req.id), 'DELETE', { token: req.ownerToken })
  } catch (e) {
    if (!(e instanceof RequestError) || e.status !== 404) throw e // already gone is fine
  }
}

/** Ask the server for new answers. Returns only the requests that changed. */
export async function fetchAnswers(requests: HelpRequest[]): Promise<HelpRequest[]> {
  const out: HelpRequest[] = []
  await Promise.all(requests.map(async req => {
    try {
      const { answer } = await openRequest(req.id, req.key)
      if (!answer) return
      const same = JSON.stringify(answer.answers) === JSON.stringify(req.answers) && (answer.message || '') === (req.message || '')
      if (same) return
      const { message: _m, addedAt: _a, ...rest } = req
      out.push({ ...rest, answers: answer.answers, ...(answer.message ? { message: answer.message } : {}), answeredAt: new Date().toISOString() })
    } catch { /* offline, expired or cancelled: leave it as it was */ }
  }))
  return out
}

// ---------------------------------------------------------------- pure plan edits

const stamp = (plan: PlanV2, requests: HelpRequest[]): PlanV2 => ({ ...plan, requests, lastUpdated: new Date().toISOString() })

export function addRequest(plan: PlanV2, req: HelpRequest): PlanV2 {
  return stamp(plan, [...(plan.requests || []), req])
}

export function removeRequest(plan: PlanV2, id: string): PlanV2 {
  return stamp(plan, (plan.requests || []).filter(r => r.id !== id))
}

export function mergeAnswers(plan: PlanV2, changed: HelpRequest[]): PlanV2 {
  if (!changed.length) return plan
  const by = new Map(changed.map(c => [c.id, c]))
  return stamp(plan, (plan.requests || []).map(r => by.get(r.id) || r))
}

/** Uncovered time, with children who share the same gap put together. */
export function gapSlots(plan: PlanV2, from?: string): RequestSlot[] {
  const by = new Map<string, RequestSlot>()
  for (const day of planCoverage(plan, { from })) {
    for (const s of day.segments) {
      if (s.activityId) continue
      const key = `${day.date}|${s.start}|${s.end}`
      const slot = by.get(key)
      if (slot) slot.personIds.push(day.personId)
      else by.set(key, { date: day.date, start: s.start, end: s.end, personIds: [day.personId] })
    }
  }
  return [...by.values()].sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
}

/** True when anything already booked for these children overlaps the slot. */
export function slotTaken(plan: PlanV2, slot: RequestSlot): boolean {
  return plan.bookings.some(b => b.date === slot.date && b.start < slot.end && b.end > slot.start && b.personIds.some(p => slot.personIds.includes(p)))
}

/** The request still waiting on this exact time, if there is one. */
export function pendingFor(plan: PlanV2, date: string, start: number, end: number, personId: string): HelpRequest | undefined {
  return (plan.requests || []).find(r => !r.answers && r.slots.some(s => s.date === date && s.start < end && s.end > start && s.personIds.includes(personId)))
}

/**
 * Put the accepted times in the plan under the helper's name. Times that have
 * been filled since are left alone; `skipped` counts them.
 */
export function applyAnswers(plan: PlanV2, id: string): { plan: PlanV2; added: number; skipped: number } {
  const req = (plan.requests || []).find(r => r.id === id)
  if (!req?.answers) return { plan, added: 0, skipped: 0 }
  const people = new Set(plan.people.map(p => p.id))
  const yes = req.slots
    .filter((_, i) => req.answers![i] === 'yes')
    .map(s => ({ ...s, personIds: s.personIds.filter(p => people.has(p)) }))
    .filter(s => s.personIds.length)
  const open = yes.filter(s => !slotTaken(plan, s))
  let next = plan
  if (open.length) {
    const name = req.helper.trim()
    let activityId = plan.activities.find(a => a.name.trim().toLowerCase() === name.toLowerCase())?.id
    if (!activityId) { const added = addActivity(next, { name }); next = added.plan; activityId = added.id }
    for (const s of open) next = paintBooking(next, { ...s, activityId })
  }
  next = stamp(next, (next.requests || []).map(r => (r.id === id ? { ...r, addedAt: new Date().toISOString() } : r)))
  return { plan: next, added: open.length, skipped: yes.length - open.length }
}

const helperActivity = (plan: PlanV2, req: HelpRequest) =>
  plan.activities.find(a => a.name.trim().toLowerCase() === req.helper.trim().toLowerCase())?.id

/** Times the helper now says no to that are still in the plan under their name (they changed their mind). */
export function withdrawnSlots(plan: PlanV2, req: HelpRequest): RequestSlot[] {
  const act = helperActivity(plan, req)
  if (!act || !req.answers) return []
  return req.slots.filter((s, i) => req.answers![i] === 'no'
    && plan.bookings.some(b => b.activityId === act && b.date === s.date && b.start <= s.start && b.end >= s.end && b.personIds.some(p => s.personIds.includes(p))))
}

export function removeWithdrawn(plan: PlanV2, req: HelpRequest): PlanV2 {
  return withdrawnSlots(plan, req).reduce((p, s) => clearRange(p, s.date, s.personIds, s.start, s.end), plan)
}
