import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlan, paintBooking, setLocked, starterActivities } from './edit'
import { addAdult, leaveTogether, leaveUse, removeAdult } from './leave'
import { applyAnswers, addRequest, cancelRequest, fetchAnswers, gapSlots, mergeAnswers, openRequest, removeWithdrawn, sendAnswer, sendRequest, withdrawnSlots } from './requests'
import { alertsFor, buildIcs, deadlineEvent, planEvents } from './ics'
import { createShareUrl } from './share'
// The real worker, so the test covers its routing too.
import worker from '../../worker/index.js'

const base = () => createPlan({
  startDate: '2027-07-26', endDate: '2027-07-30', people: [{ name: 'Maya' }, { name: 'Leo' }],
  activities: starterActivities({ camp: 'Camp', grandparents: 'Grandparents', parentOff: 'Parent off work', holiday: 'Family holiday', school: 'School' }),
})
const h = (n: number) => n * 60

describe('leave', () => {
  it('counts siblings once, short days as half, and skips bank holidays', () => {
    let p = addAdult(base(), 'Dad', 3, 'Dad off work')
    expect(p.activities.filter(a => a.leaveFor?.length).map(a => a.name)).toEqual(['Dad off work', 'Family holiday'])
    p = paintBooking(p, { date: '2027-07-26', personIds: ['p_1', 'p_2'], activityId: 'cat_parent', start: h(8), end: h(18) })
    p = paintBooking(p, { date: '2027-07-27', personIds: ['p_1'], activityId: 'cat_parent', start: h(8), end: h(13) })
    p = paintBooking(p, { date: '2027-07-28', personIds: ['p_1'], activityId: 'cat_parent', start: h(8), end: h(18) })
    expect(leaveUse(p)[0]).toMatchObject({ used: 2.5, left: 0.5 })
    expect(leaveUse(setLocked(p, { '2027-07-28': { kind: 'bank', label: '' } }))[0].used).toBe(1.5)
  })
  it('adds split hours on one day together', () => {
    let p = addAdult(base(), 'Dad', 3, 'Dad off work')
    p = paintBooking(p, { date: '2027-07-26', personIds: ['p_1'], activityId: 'cat_parent', start: h(8), end: h(12) })
    p = paintBooking(p, { date: '2027-07-26', personIds: ['p_1'], activityId: 'cat_parent', start: h(13), end: h(18) })
    expect(leaveUse(p)[0].used).toBe(1)
  })
  it('counts a family holiday for both adults and lets one be removed', () => {
    let p = addAdult(addAdult(base(), 'Mum', 5, 'Mum off work'), 'Dad', 0, 'Dad off work')
    p = paintBooking(p, { date: '2027-07-26', personIds: ['p_1'], activityId: 'cat_hol', start: h(8), end: h(18) })
    expect(leaveUse(p).map(u => u.left)).toEqual([4, -1])
    expect(leaveTogether(p)).toEqual(['2027-07-26'])
    const q = removeAdult(p, p.adults![0].id)
    expect(leaveUse(q)).toHaveLength(1)
    expect(q.bookings).toHaveLength(1)
  })
})

describe('calendar file', () => {
  it('escapes, folds to 75 bytes and rolls past midnight', () => {
    const ics = buildIcs([{ uid: 'x', title: 'Mamie, Léo; ' + 'é'.repeat(80), date: '2027-07-31', start: h(20), end: h(24), alerts: [60] }], 'Été', new Date('2027-01-01T00:00:00Z'))
    expect(ics).toContain('DTSTART:20270731T200000\r\n')
    expect(ics).toContain('DTEND:20270801T000000\r\n')
    expect(ics).toContain('SUMMARY:Mamie\\, Léo\\; ')
    expect(ics).toContain('TRIGGER:-PT60M')
    for (const l of ics.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
  })
  it('puts the evening alert at 7pm the day before', () => {
    expect(alertsFor('evening', h(8))).toEqual([13 * 60])
  })
  it('makes events for the chosen child, with gaps', () => {
    const p = paintBooking(base(), { date: '2027-07-26', personIds: ['p_1', 'p_2'], activityId: 'cat_camp', start: h(8), end: h(15) })
    const ev = planEvents(p, { personIds: ['p_1'], includeGaps: true, alert: 'none', nameOf: () => 'Maya', gapTitle: n => `Nobody: ${n}` })
    expect(ev[0]).toMatchObject({ title: 'Camp (Maya)', start: h(8) })
    expect(ev[1]).toMatchObject({ title: 'Nobody: Maya', start: h(15), end: h(18) })
    expect(ev).toHaveLength(6)
  })
  it('reminds a week before, the day before and on the day, at 9', () => {
    const ics = buildIcs([deadlineEvent({ id: 'a', name: 'Camp', color: '#000000', kind: 'care', price: { amount: 0, per: 'free' }, bookBy: '2027-03-31' }, 'Book Camp')], 'x')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270331')
    expect(ics).toContain('DTEND;VALUE=DATE:20270401')
    expect(ics.match(/TRIGGER.*/g)!.map(s => s.trim())).toEqual(['TRIGGER:-PT9540M', 'TRIGGER:-PT900M', 'TRIGGER:PT540M'])
  })
})

describe('asking a helper, through the real worker', () => {
  const store = new Map<string, string>()
  const env = {
    CALENDAR_DATA: {
      put: async (k: string, v: string) => { store.set(k, v) },
      get: async (k: string, type?: string) => (store.has(k) ? (type === 'json' ? JSON.parse(store.get(k)!) : store.get(k)) : null),
      delete: async (k: string) => { store.delete(k) },
    },
    ASSETS: { fetch: async () => new Response('404', { status: 404 }) },
  }
  const send = (path: string, init?: RequestInit) => worker.fetch(new Request('https://x.test' + path, init), env, { waitUntil() {} })
  beforeEach(() => { store.clear(); vi.stubGlobal('fetch', send) })
  afterEach(() => vi.unstubAllGlobals())

  const ask = async () => {
    let p = paintBooking(base(), { date: '2027-07-27', personIds: ['p_1', 'p_2'], activityId: 'cat_camp', start: h(8), end: h(15) })
    const slots = gapSlots(p).filter(s => s.date <= '2027-07-27')
    const req = await sendRequest({ from: 'Hannah', helper: 'Grandma', slots: slots.map(s => ({ date: s.date, start: s.start, end: s.end, children: ['Maya', 'Leo'] })) }, slots)
    p = addRequest(p, req)
    return { p, req }
  }

  it('goes there and back, and fills the plan', async () => {
    const { p, req } = await ask()
    expect(req.slots).toHaveLength(2)
    expect([...store.values()].join()).not.toContain('Grandma')
    expect(await fetchAnswers(p.requests!)).toEqual([])
    expect((await openRequest(req.id, req.key)).question.from).toBe('Hannah')
    await sendAnswer(req.id, req.key, { answers: ['no', 'yes'], message: ' Happy to ' })
    const q = mergeAnswers(p, await fetchAnswers(p.requests!))
    expect(q.requests![0]).toMatchObject({ answers: ['no', 'yes'], message: 'Happy to' })
    const { plan, added, skipped } = applyAnswers(q, req.id)
    expect([added, skipped]).toEqual([1, 0])
    const gran = plan.activities.find(a => a.name === 'Grandma')!
    expect(plan.bookings.find(b => b.activityId === gran.id)).toMatchObject({ date: '2027-07-27', start: h(15), end: h(18), personIds: ['p_1', 'p_2'] })
    expect(await fetchAnswers(plan.requests!)).toEqual([])
  })
  it('never replaces time that was filled in the meantime', async () => {
    const { p, req } = await ask()
    await sendAnswer(req.id, req.key, { answers: ['yes', 'yes'] })
    let q = mergeAnswers(p, await fetchAnswers(p.requests!))
    q = paintBooking(q, { date: '2027-07-27', personIds: ['p_1'], activityId: 'cat_gran', start: h(16), end: h(17) })
    expect(applyAnswers(q, req.id)).toMatchObject({ added: 1, skipped: 1 })
  })
  it('spots a yes that turned into a no after it was added', async () => {
    const { p, req } = await ask()
    await sendAnswer(req.id, req.key, { answers: ['no', 'yes'] })
    const added = applyAnswers(mergeAnswers(p, await fetchAnswers(p.requests!)), req.id).plan
    expect(withdrawnSlots(added, added.requests![0])).toEqual([])
    await sendAnswer(req.id, req.key, { answers: ['no', 'no'] })
    const q = mergeAnswers(added, await fetchAnswers(added.requests!))
    expect(withdrawnSlots(q, q.requests![0])).toHaveLength(1)
    const cleared = removeWithdrawn(q, q.requests![0])
    expect(withdrawnSlots(cleared, cleared.requests![0])).toEqual([])
    expect(cleared.bookings).toHaveLength(1)
  })
  it('refuses answers and cancellations without the right token, and other sites', async () => {
    const { req } = await ask()
    await expect(sendAnswer(req.id, 'ab'.repeat(32), { answers: ['yes', 'yes'] })).rejects.toMatchObject({ status: 403 })
    await expect(cancelRequest({ ...req, ownerToken: 'nope' })).rejects.toMatchObject({ status: 403 })
    expect((await send('/api/requests', { method: 'POST', headers: { Origin: 'https://evil.test' }, body: '{}' })).status).toBe(403)
    expect((await send('/api/requests', { method: 'POST', body: '{"ciphertext":"zz"}' })).status).toBe(400)
    expect((await send('/api/requests/not-an-id')).status).toBe(404)
    await cancelRequest(req)
    expect(store.size).toBe(0)
    await cancelRequest(req) // twice is fine
  })
  it('keeps request keys out of shared links', async () => {
    const { p } = await ask()
    let body = ''
    const spy = vi.spyOn(crypto.subtle, 'encrypt').mockImplementation(async (_a, _k, data) => { body = new TextDecoder().decode(data as ArrayBuffer); return new ArrayBuffer(8) })
    await createShareUrl(p, { editable: true, base: 'https://x.test/en/calendar' }).catch(() => {})
    spy.mockRestore()
    expect(body).toContain('Camp')
    expect(body).not.toContain('ownerToken')
  })
})
