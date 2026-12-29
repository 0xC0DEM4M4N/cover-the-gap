/** The example plan used on the demo page and the landing page: two children, six weeks of summer. */
import type { Activity, Booking, PlanV2 } from './types'
import { PLAN_VERSION } from './types'

export interface DemoNames {
  planName: string
  maya: string
  leo: string
  camp: string
  gym: string
  tennis: string
  grandma: string
  swim: string
  dad: string
  away: string
  mumName: string
  dadName: string
}

const h = (hh: number, mm = 0) => hh * 60 + mm

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Monday of the coming summer holiday (on or after 20 July). */
export function demoStart(today = new Date()): Date {
  let year = today.getFullYear()
  if (today.getMonth() > 6 || (today.getMonth() === 6 && today.getDate() > 20)) year++
  const d = new Date(year, 6, 20, 12)
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1)
  return d
}

export function createDemoPlan(names: DemoNames, today = new Date()): PlanV2 {
  const monday = demoStart(today)
  const day = (week: number, weekday: number) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + week * 7 + weekday)
    return iso(d)
  }
  const activities: Activity[] = [
    { id: 'camp', name: names.camp, color: '#2B5FD9', kind: 'care', price: { amount: 40, per: 'day' }, bookBy: day(-8, 4), booked: true },
    { id: 'gym', name: names.gym, color: '#5C6AC4', kind: 'care', price: { amount: 35, per: 'day' } },
    { id: 'tennis', name: names.tennis, color: '#2F7D32', kind: 'care', price: { amount: 30, per: 'day' }, bookBy: day(-1, 4) },
    { id: 'gran', name: names.grandma, color: '#7C4DDB', kind: 'care', price: { amount: 0, per: 'free' } },
    { id: 'swim', name: names.swim, color: '#0B7C8C', kind: 'care', price: { amount: 8, per: 'session' } },
    { id: 'dad', name: names.dad, color: '#B07A12', kind: 'care', price: { amount: 0, per: 'free' }, leaveFor: ['dad'] },
    { id: 'away', name: names.away, color: '#C2255C', kind: 'care', price: { amount: 0, per: 'free' }, leaveFor: ['mum', 'dad'] },
  ]
  let n = 0
  const bookings: Booking[] = []
  const b = (date: string, who: string[], activityId: string, start: number, end: number) =>
    bookings.push({ id: `d${++n}`, date, personIds: who, activityId, start, end })
  const both = ['maya', 'leo']
  const std = (date: string, who: string[], act: string) => { b(date, who, act, h(8), h(15)); b(date, who, 'gran', h(15), h(18)) }

  // Week 1: camp, with the two gaps from the mockups
  std(day(0, 0), both, 'camp')
  b(day(0, 1), both, 'camp', h(8), h(15)); b(day(0, 1), ['maya'], 'gran', h(16, 30), h(18)); b(day(0, 1), ['leo'], 'gran', h(15), h(18))
  std(day(0, 2), ['maya'], 'camp'); b(day(0, 2), ['leo'], 'camp', h(8), h(13)); b(day(0, 2), ['leo'], 'swim', h(13), h(14))
  b(day(0, 3), ['maya'], 'dad', h(8), h(12)); b(day(0, 3), ['maya'], 'swim', h(12), h(13)); b(day(0, 3), ['maya'], 'dad', h(13), h(18)); b(day(0, 3), ['leo'], 'dad', h(8), h(18))
  std(day(0, 4), both, 'camp')
  // Week 2: gymnastics camp
  for (let i = 0; i < 5; i++) std(day(1, i), both, 'gym')
  // Week 3: tennis, one gap for Leo on Wednesday
  for (let i = 0; i < 5; i++) {
    if (i === 2) { std(day(2, i), ['maya'], 'tennis'); b(day(2, i), ['leo'], 'tennis', h(8), h(13)) }
    else std(day(2, i), both, 'tennis')
  }
  // Week 4: away
  for (let i = 0; i < 5; i++) b(day(3, i), both, 'away', h(8), h(18))
  // Week 5: camp, Maya's Tuesday pick-up gap
  for (let i = 0; i < 5; i++) {
    if (i === 1) { b(day(4, i), both, 'camp', h(8), h(15)); b(day(4, i), ['maya'], 'gran', h(15), h(17)); b(day(4, i), ['leo'], 'gran', h(15), h(18)) }
    else std(day(4, i), both, 'camp')
  }
  // Week 6: Dad's leave
  for (let i = 0; i < 5; i++) b(day(5, i), both, 'dad', h(8), h(18))

  return {
    version: PLAN_VERSION,
    name: names.planName,
    startDate: day(0, 0),
    endDate: day(5, 4),
    includeWeekends: false,
    day: { start: h(8), end: h(18) },
    people: [{ id: 'maya', name: names.maya, age: 9 }, { id: 'leo', name: names.leo, age: 6 }],
    activities,
    adults: [{ id: 'mum', name: names.mumName, allowance: 8 }, { id: 'dad', name: names.dadName, allowance: 12 }],
    bookings,
    locked: {},
    region: 'auto',
    savedName: '',
  }
}
