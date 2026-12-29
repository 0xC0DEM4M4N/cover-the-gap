import { describe, expect, it } from 'vitest'
import {
  addActivity, addPerson, clearRange, createDemoPlan, createPlan, dayCoverage, deleteActivity, deleteBooking,
  paintBooking, paintBookings, planSummary, removePerson, removePersonFromBooking, setDates, toLegacyV1, updateBooking,
  updatePlan, type PlanV2,
} from './index'
import { KEYS, listSaves, loadCurrent, loadSave, migrateStorage, saveCurrent, writeSave, type KV } from './storage'

const h = (hh: number, mm = 0) => hh * 60 + mm

function base(): PlanV2 {
  const p = createPlan({
    name: 'Summer', startDate: '2026-07-20', endDate: '2026-07-24',
    people: [{ name: 'Maya' }, { name: 'Leo' }],
    activities: [
      { id: 'camp', name: 'Camp', color: '#2B5FD9', kind: 'care', price: { amount: 40, per: 'day' } },
      { id: 'gran', name: 'Grandma', color: '#7C4DDB', kind: 'care', price: { amount: 0, per: 'free' } },
    ],
  })
  return p
}
const segs = (p: PlanV2, date: string, who: string) =>
  dayCoverage(p, date, who).segments.map(s => `${s.activityId ?? '-'} ${s.start / 60}-${s.end / 60}`)

describe('painting bookings', () => {
  it('books a range and replaces what was there', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(18) })
    p = paintBooking(p, { date: '2026-07-20', personIds: ['p_1'], activityId: 'gran', start: h(15), end: h(18) })
    expect(segs(p, '2026-07-20', 'p_1')).toEqual(['camp 8-15', 'gran 15-18'])
  })

  it('splits a booking when painting into the middle of it', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(18) })
    p = paintBooking(p, { date: '2026-07-20', personIds: ['p_1'], activityId: 'gran', start: h(12), end: h(13) })
    expect(segs(p, '2026-07-20', 'p_1')).toEqual(['camp 8-12', 'gran 12-13', 'camp 13-18'])
  })

  it('keeps a shared booking for the other child', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1', 'p_2'], activityId: 'camp', start: h(8), end: h(18) })
    p = clearRange(p, '2026-07-20', ['p_2'], h(14), h(18))
    expect(segs(p, '2026-07-20', 'p_1')).toEqual(['camp 8-18'])
    expect(segs(p, '2026-07-20', 'p_2')).toEqual(['camp 8-14', '- 14-18'])
  })

  it('joins back-to-back blocks of the same thing', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(13) })
    p = paintBooking(p, { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(13), end: h(18) })
    expect(p.bookings).toHaveLength(1)
    expect(p.bookings[0]).toMatchObject({ start: h(8), end: h(18) })
  })

  it('copies to several days and ignores unknown activities or empty ranges', () => {
    const p = paintBookings(base(), ['2026-07-21', '2026-07-22'], { personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(15) })
    expect(p.bookings.map(b => b.date)).toEqual(['2026-07-21', '2026-07-22'])
    expect(paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'nope', start: h(8), end: h(9) }).bookings).toHaveLength(0)
    expect(paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(9), end: h(9) }).bookings).toHaveLength(0)
  })

  it('edits, removes a child from, and deletes bookings', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1', 'p_2'], activityId: 'camp', start: h(8), end: h(15) })
    const id = p.bookings[0].id
    p = updateBooking(p, id, { end: h(16) })
    expect(segs(p, '2026-07-20', 'p_2')).toEqual(['camp 8-16', '- 16-18'])
    const id2 = p.bookings[0].id
    p = removePersonFromBooking(p, id2, 'p_2')
    expect(segs(p, '2026-07-20', 'p_2')).toEqual(['- 8-18'])
    p = deleteBooking(p, p.bookings[0].id)
    expect(p.bookings).toHaveLength(0)
  })

  it('does not mutate the original plan', () => {
    const p = base()
    const before = JSON.stringify(p)
    paintBooking(p, { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(18) })
    expect(JSON.stringify(p)).toBe(before)
  })
})

describe('people, activities and settings', () => {
  it('adds and removes people, keeping at least one', () => {
    let { plan: p, id } = addPerson(base(), '  Sam ', 4)
    expect(p.people.find(x => x.id === id)).toMatchObject({ id, name: 'Sam', age: 4, color: expect.any(String) })
    p = paintBooking(p, { date: '2026-07-20', personIds: ['p_1', id], activityId: 'camp', start: h(8), end: h(18) })
    p = removePerson(p, id)
    expect(p.people.map(x => x.name)).toEqual(['Maya', 'Leo'])
    expect(p.bookings[0].personIds).toEqual(['p_1'])
    const solo = createPlan({ startDate: '2026-07-20', endDate: '2026-07-21' })
    expect(removePerson(solo, solo.people[0].id).people).toHaveLength(1)
  })

  it('adds activities with an unused colour and deletes their bookings with them', () => {
    let { plan: p, id } = addActivity(base(), { name: 'Tennis' })
    expect(p.activities.find(a => a.id === id)?.color).not.toBe('#2B5FD9')
    p = paintBooking(p, { date: '2026-07-20', personIds: ['p_1'], activityId: id, start: h(8), end: h(9) })
    p = deleteActivity(p, id)
    expect(p.bookings).toHaveLength(0)
  })

  it('resets bank holidays when dates or region change', () => {
    const p = { ...base(), locked: { '2026-07-21': { kind: 'bank' as const, label: 'x' } } }
    expect(setDates(p, '2026-07-01', '2026-07-31').locked).toEqual({})
    expect(setDates(p, '2026-07-31', '2026-07-01')).toBe(p)
    expect(updatePlan(p, { region: 'FR' }).locked).toEqual({})
  })
})

describe('demo plan', () => {
  it('matches the numbers shown in the designs', () => {
    const p = createDemoPlan({ planName: 'Summer', maya: 'Maya', leo: 'Leo', camp: 'Camp', gym: 'Gym', tennis: 'Tennis', grandma: 'Grandma', swim: 'Swim', dad: 'Dad', away: 'Away', mumName: 'Mum', dadName: 'Dad' }, new Date(2026, 0, 1))
    expect(p.startDate).toBe('2026-07-20')
    const s = planSummary(p)
    expect(s.uncoveredMinutes).toBe(h(11, 30))
    expect(s.daysWithGaps).toBe(4)
    expect(planSummary(p, { to: '2026-07-24' }).cost.total).toBe(336)
  })
})

describe('compare adapter', () => {
  it('turns one child’s day back into whole days and halves', () => {
    let p = paintBooking(base(), { date: '2026-07-20', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(18) })
    p = paintBooking(p, { date: '2026-07-21', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(13) })
    p = paintBooking(p, { date: '2026-07-21', personIds: ['p_1'], activityId: 'gran', start: h(13), end: h(18) })
    p = paintBooking(p, { date: '2026-07-22', personIds: ['p_1'], activityId: 'camp', start: h(8), end: h(9) })
    const v1 = toLegacyV1(p, 'p_1')
    expect(v1.events['2026-07-20']).toEqual({ type: 'fullDay', categoryId: 'camp' })
    expect(v1.events['2026-07-21']).toEqual({ type: 'split', morningId: 'camp', afternoonId: 'gran' })
    expect(v1.events['2026-07-22']).toBeUndefined() // mostly a gap
  })
})

describe('storage', () => {
  const mem = (): KV & { data: Map<string, string> } => {
    const data = new Map<string, string>()
    return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: k => void data.delete(k) }
  }

  it('copies v1 data across once and leaves the originals', () => {
    const s = mem()
    const v1 = { customerName: 'Old', startDate: '2026-07-20', endDate: '2026-07-21', includeWeekends: false, holidaysCountry: 'auto', savedName: 'Old',
      categories: [{ id: 'cat_x', name: 'X', color: '#000000', cost: 5 }], events: { '2026-07-20': { type: 'fullDay', categoryId: 'cat_x' } } }
    s.setItem(KEYS.v1Current, JSON.stringify(v1))
    s.setItem(KEYS.v1SavePrefix + 'Old', JSON.stringify(v1))
    s.setItem(KEYS.v1Index, JSON.stringify([{ name: 'Old', timestamp: '2026-01-01T00:00:00Z' }]))
    migrateStorage(s)
    expect(loadCurrent(s)?.bookings).toHaveLength(1)
    expect(listSaves(s).map(e => e.name)).toEqual(['Old'])
    expect(loadSave('Old', s)?.version).toBe(2)
    expect(s.getItem(KEYS.v1Current)).not.toBeNull()
    // running again doesn't duplicate or overwrite newer v2 data
    saveCurrent({ ...loadCurrent(s)!, name: 'Newer' }, s)
    migrateStorage(s)
    expect(loadCurrent(s)?.name).toBe('Newer')
  })

  it('never stores edit keys', () => {
    const s = mem()
    writeSave('A', { ...base(), editKey: 'secret' }, s)
    saveCurrent({ ...base(), editKey: 'secret' }, s)
    expect([...s.data.values()].some(v => v.includes('secret'))).toBe(false)
  })
})
