import { describe, expect, it } from 'vitest'
import { ACTIVITY_COLOURS } from './edit'
import { textOn } from './color'
import { shortLabels, personColor, nextPersonColor, PERSON_COLOURS } from './people'
import { contrastRatio } from './color'
import type { CalendarState } from '../types'
import {
  bookingCosts, dayCoverage, formatDuration, formatTime, migrateV1ToV2, parseTime, planCoverage,
  planDates, planSummary, toPlanV2, type Booking, type PlanV2,
} from './index'

const h = (hh: number, mm = 0) => hh * 60 + mm

function v1(overrides: Partial<CalendarState> = {}): CalendarState {
  return {
    customerName: 'Summer',
    startDate: '2026-07-20',
    endDate: '2026-07-24',
    includeWeekends: false,
    categories: [
      { id: 'cat_sch', name: 'School', color: '#87CEEB', cost: 0 },
      { id: 'cat_bank', name: 'Bank Holiday', color: '#D85A30', cost: 0 },
      { id: 'cat_camp', name: 'Camp', color: '#2B5FD9', cost: 40 },
      { id: 'cat_gran', name: 'Grandma', color: '#7C4DDB', cost: 0 },
    ],
    holidaysCountry: 'GB',
    savedName: '',
    events: {},
    ...overrides,
  }
}

describe('time helpers', () => {
  it('parses and formats times', () => {
    expect(parseTime('08:30')).toBe(510)
    expect(parseTime('24:00')).toBe(1440)
    expect(parseTime('24:01')).toBeNull()
    expect(parseTime('8.30')).toBeNull()
    expect(formatTime(510)).toBe('08:30')
    expect(formatDuration(330)).toBe('5 h 30 m')
    expect(formatDuration(60)).toBe('1 h')
    expect(formatDuration(45)).toBe('45 m')
  })
})

describe('migrating v1 plans', () => {
  it('turns whole days and halves into timed bookings for one child', () => {
    const plan = migrateV1ToV2(v1({
      events: {
        '2026-07-20': { type: 'fullDay', categoryId: 'cat_camp' },
        '2026-07-21': { type: 'split', morningId: 'cat_camp', afternoonId: 'cat_gran' },
        '2026-07-22': { type: 'split', afternoonId: 'cat_gran' },
        '2026-07-23': { type: 'locked', label: 'Bank holiday', subtype: 'bank' },
        '2026-07-24': { type: 'fullDay', categoryId: 'cat_deleted' },
      },
    }))
    expect(plan.version).toBe(2)
    expect(plan.people).toEqual([{ id: 'p_1', name: '' }])
    expect(plan.day).toEqual({ start: h(8), end: h(18) })
    expect(plan.region).toBe('GB-ENG-WLS') // old code upgraded by migrateState
    const simple = plan.bookings.map(b => [b.date, b.activityId, b.start, b.end])
    expect(simple).toEqual([
      ['2026-07-20', 'cat_camp', h(8), h(18)],
      ['2026-07-21', 'cat_camp', h(8), h(13)],
      ['2026-07-21', 'cat_gran', h(13), h(18)],
      ['2026-07-22', 'cat_gran', h(13), h(18)],
    ])
    expect(plan.locked['2026-07-23']).toEqual({ kind: 'bank', label: 'Bank holiday' })
    expect(plan.activities.find(a => a.id === 'cat_bank')).toBeUndefined()
    expect(plan.activities.find(a => a.id === 'cat_sch')?.kind).toBe('school')
    expect(plan.activities.find(a => a.id === 'cat_camp')?.price).toEqual({ amount: 40, per: 'session' })
  })

  it('handles the even older "eveningId" field and leaves the input untouched', () => {
    const input = v1({ events: { '2026-07-20': { type: 'split', morningId: 'cat_camp', eveningId: 'cat_gran' } as never } })
    const before = JSON.stringify(input)
    const plan = migrateV1ToV2(input)
    expect(plan.bookings.map(b => b.activityId)).toEqual(['cat_camp', 'cat_gran'])
    expect(JSON.stringify(input)).toBe(before)
  })

  it('keeps v1 totals: each half is charged as a session', () => {
    const plan = migrateV1ToV2(v1({
      events: {
        '2026-07-20': { type: 'fullDay', categoryId: 'cat_camp' },
        '2026-07-21': { type: 'split', morningId: 'cat_camp', afternoonId: 'cat_camp' },
      },
    }))
    expect(bookingCosts(plan).total).toBe(120)
  })

  it('passes v2 plans straight through', () => {
    const plan = migrateV1ToV2(v1())
    expect(toPlanV2(plan)).toBe(plan)
  })
})

/** The example week from the redesign mockups. */
function exampleWeek(): PlanV2 {
  const base = migrateV1ToV2(v1())
  let n = 0
  const b = (date: string, who: string[], act: string, start: number, end: number): Booking =>
    ({ id: `x${++n}`, date, personIds: who, activityId: act, start, end })
  const both = ['maya', 'leo']
  return {
    ...base,
    people: [{ id: 'maya', name: 'Maya', age: 9 }, { id: 'leo', name: 'Leo', age: 6 }],
    activities: [
      { id: 'camp', name: 'Holiday camp', color: '#2B5FD9', kind: 'care', price: { amount: 40, per: 'day' } },
      { id: 'gran', name: 'Grandma', color: '#7C4DDB', kind: 'care', price: { amount: 0, per: 'free' } },
      { id: 'swim', name: 'Swimming', color: '#0B7C8C', kind: 'care', price: { amount: 8, per: 'session' } },
      { id: 'dad', name: 'Dad off work', color: '#F2B544', kind: 'care', price: { amount: 0, per: 'free' } },
    ],
    bookings: [
      b('2026-07-20', both, 'camp', h(8), h(15)), b('2026-07-20', both, 'gran', h(15), h(18)),
      b('2026-07-21', both, 'camp', h(8), h(15)), b('2026-07-21', ['maya'], 'gran', h(16, 30), h(18)), b('2026-07-21', ['leo'], 'gran', h(15), h(18)),
      b('2026-07-22', ['maya'], 'camp', h(8), h(15)), b('2026-07-22', ['maya'], 'gran', h(15), h(18)),
      b('2026-07-22', ['leo'], 'camp', h(8), h(13)), b('2026-07-22', ['leo'], 'swim', h(13), h(14)),
      b('2026-07-23', ['maya'], 'dad', h(8), h(12)), b('2026-07-23', ['maya'], 'swim', h(12), h(13)), b('2026-07-23', ['maya'], 'dad', h(13), h(18)),
      b('2026-07-23', ['leo'], 'dad', h(8), h(18)),
      b('2026-07-24', both, 'camp', h(8), h(15)), b('2026-07-24', both, 'gran', h(15), h(18)),
    ],
  }
}

describe('coverage', () => {
  it('finds the gaps in the example week', () => {
    const plan = exampleWeek()
    const tue = dayCoverage(plan, '2026-07-21', 'maya')
    expect(tue.gapMinutes).toBe(90)
    expect(tue.segments.map(s => [s.activityId, s.start, s.end])).toEqual([
      ['camp', h(8), h(15)], [null, h(15), h(16, 30)], ['gran', h(16, 30), h(18)],
    ])
    expect(dayCoverage(plan, '2026-07-22', 'leo').gapMinutes).toBe(240)

    const summary = planSummary(plan)
    expect(summary.uncoveredMinutes).toBe(330) // 5 h 30 m, as on the board
    expect(summary.daysWithGaps).toBe(2)
    expect(summary.daysToCover).toBe(5)
    expect(summary.cost.total).toBe(336) // camp £40/day per child + two swims
    expect(summary.cost.byPerson).toEqual({ maya: 168, leo: 168 })
    expect(summary.averagePerDay).toBe(67.2)
  })

  it('filters by child, like the chips on the board', () => {
    const s = planSummary(exampleWeek(), { personIds: ['maya'] })
    expect(s.uncoveredMinutes).toBe(90)
    expect(s.cost.total).toBe(168)
  })

  it('clips bookings to the day and reports clashes', () => {
    const plan = exampleWeek()
    plan.bookings.push({ id: 'early', date: '2026-07-20', personIds: ['maya'], activityId: 'swim', start: h(6), end: h(9) })
    const mon = dayCoverage(plan, '2026-07-20', 'maya')
    expect(mon.overlaps).toEqual(['x1']) // the 06:00 swim starts first, so camp clashes with it
    expect(mon.segments[0]).toMatchObject({ activityId: 'swim', start: h(8), end: h(9) })
    expect(mon.segments[1]).toMatchObject({ activityId: 'camp', start: h(9), end: h(15) })
    expect(mon.gapMinutes).toBe(0)
  })

  it('uses a child’s own day when they have one', () => {
    const plan = exampleWeek()
    plan.people[1].day = { start: h(8), end: h(17, 30) }
    expect(dayCoverage(plan, '2026-07-22', 'leo').gapMinutes).toBe(210)
  })

  it('skips bank holidays and hidden weekends, and spots full school days', () => {
    const plan = exampleWeek()
    plan.endDate = '2026-07-27'
    plan.locked['2026-07-27'] = { kind: 'bank', label: '' }
    expect(planDates(plan)).not.toContain('2026-07-25')
    const days = planCoverage(plan, { from: '2026-07-27' })
    expect(days.every(d => d.locked && d.gapMinutes === 0)).toBe(true)

    plan.activities.push({ id: 'sch', name: 'School', color: '#87CEEB', kind: 'school', price: { amount: 0, per: 'free' } })
    plan.bookings = plan.bookings.filter(b => b.date !== '2026-07-24')
    plan.bookings.push({ id: 's1', date: '2026-07-24', personIds: ['maya', 'leo'], activityId: 'sch', start: h(8), end: h(18) })
    const s = planSummary(plan)
    expect(s.daysToCover).toBe(4) // Fri is school for both, Mon 27 is a bank holiday
  })
})

describe('pricing', () => {
  const plan = (per: 'day' | 'session' | 'hour' | 'free', amount: number): PlanV2 => ({
    ...exampleWeek(),
    activities: [{ id: 'a', name: 'A', color: '#000000', kind: 'care', price: { amount, per } }],
    bookings: [
      { id: '1', date: '2026-07-20', personIds: ['maya', 'leo'], activityId: 'a', start: h(8), end: h(10) },
      { id: '2', date: '2026-07-20', personIds: ['maya'], activityId: 'a', start: h(14), end: h(15, 30) },
    ],
  })
  it('charges per day once per child per day', () => expect(bookingCosts(plan('day', 30)).total).toBe(60))
  it('charges per session per booking per child', () => expect(bookingCosts(plan('session', 10)).total).toBe(30))
  it('charges per hour pro rata', () => expect(bookingCosts(plan('hour', 7)).total).toBe(38.5))
  it('never charges free activities', () => expect(bookingCosts(plan('free', 99)).total).toBe(0))
})


describe('people', () => {
  it('keeps labels apart when names share a start', () => {
    expect(shortLabels(['Amelie', 'Amandine'])).toEqual(['Ame', 'Ama'])
    expect(shortLabels(['Maya', 'Leo'])).toEqual(['M', 'L'])
    expect(shortLabels(['Sam', 'Sam'])).toEqual(['Sam 1', 'Sam 2'])
    expect(shortLabels(['Ann', 'Anna'])).toEqual(['Ann', 'Anna'])
    expect(shortLabels(['', 'Leo'])).toEqual(['1', 'L'])
  })
  it('gives each child a colour', () => {
    const plan = { people: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', color: '#123456' }] }
    expect(personColor(plan, 'a')).toBe(PERSON_COLOURS[0])
    expect(personColor(plan, 'b')).toBe('#123456')
    expect(nextPersonColor([{ id: 'a', name: 'A' }])).toBe(PERSON_COLOURS[1])
  })
  it('uses colours that take white text', () => {
    for (const c of PERSON_COLOURS) expect(contrastRatio(c, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
  })
})


describe('labels on activity colours', () => {
  it('reach 4.5:1 on every built-in colour', () => {
    for (const c of ACTIVITY_COLOURS) expect(contrastRatio(c, textOn(c))).toBeGreaterThanOrEqual(4.5)
  })
})
