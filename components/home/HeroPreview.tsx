import { formatDuration } from '@/lib/plan/time'
import { formatMoney, intlLocale } from '@/lib/plan/format'
import { textOn } from '@/lib/plan/color'

/**
 * A static picture of one example week, drawn with the same tokens as the
 * planner so it follows light and dark. Screen readers get a one-line summary
 * instead of the grid.
 */

type Kind = 'camp' | 'gran' | 'swim' | 'dad'
type Slot = [start: number, end: number, kind: Kind]

const DAY_START = 8
const DAY_END = 18
const COLOURS: Record<Kind, string> = { camp: '#2B5FD9', gran: '#7C4DDB', swim: '#0B7C8C', dad: '#F2B544' }
const PRICES = { campPerDay: 30, swimPerSession: 6 }

const WEEK: { who: 'maya' | 'leo'; days: Slot[][] }[] = [
  { who: 'maya', days: [
    [[8, 15, 'camp'], [15, 18, 'gran']],
    [[8, 15, 'camp'], [16.5, 18, 'gran']],
    [[8, 15, 'camp'], [15, 18, 'gran']],
    [[8, 12, 'dad'], [12, 13, 'swim'], [13, 18, 'dad']],
    [[8, 15, 'camp'], [15, 18, 'gran']],
  ] },
  { who: 'leo', days: [
    [[8, 15, 'camp'], [15, 18, 'gran']],
    [[8, 15, 'camp'], [15, 18, 'gran']],
    [[8, 13, 'camp'], [13, 14, 'swim']],
    [[8, 18, 'dad']],
    [[8, 15, 'camp'], [15, 18, 'gran']],
  ] },
]

type Segment = { hours: number; kind: Kind | 'gap' }

function segments(slots: Slot[]): Segment[] {
  const out: Segment[] = []
  let t = DAY_START
  for (const [a, b, kind] of slots) {
    if (a > t) out.push({ hours: a - t, kind: 'gap' })
    out.push({ hours: b - a, kind })
    t = b
  }
  if (t < DAY_END) out.push({ hours: DAY_END - t, kind: 'gap' })
  return out
}

function weekTotals() {
  let gapHours = 0
  let cost = 0
  for (const row of WEEK) {
    for (const day of row.days) {
      for (const s of segments(day)) if (s.kind === 'gap') gapHours += s.hours
      if (day.some(([, , k]) => k === 'camp')) cost += PRICES.campPerDay
      cost += day.filter(([, , k]) => k === 'swim').length * PRICES.swimPerSession
    }
  }
  return { gapMinutes: gapHours * 60, cost }
}

export interface HeroPreviewLabels {
  title: string
  hours: string
  uncovered: string
  cost: string
  camp: string
  gran: string
  swim: string
  dad: string
  gap: string
  gapKey: string
  maya: string
  leo: string
  summary: (values: { a: string; b: string; uncovered: string; cost: string }) => string
}

export default function HeroPreview({ locale, labels }: { locale: string; labels: HeroPreviewLabels }) {
  const { gapMinutes, cost } = weekTotals()
  const uncovered = formatDuration(gapMinutes)
  const money = formatMoney(cost, {}, locale)
  // Monday 19 July 2027 gives the weekday names; only the names are shown.
  const fmt = new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short' })
  const days = [0, 1, 2, 3, 4].map(i => fmt.format(new Date(2027, 6, 19 + i, 12)))
  const kinds: Kind[] = ['camp', 'gran', 'swim', 'dad']

  return (
    <figure className="m-0 rounded-[28px] p-4 sm:p-5 pl-page" style={{ backgroundAttachment: 'scroll', boxShadow: '0 30px 60px -30px var(--lp-shadow)' }}>
      <figcaption className="sr-only">
        {labels.summary({ a: labels.maya, b: labels.leo, uncovered, cost: money })}
      </figcaption>
      <div aria-hidden="true" className="font-sans">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="pl-glass-gap rounded-2xl px-3.5 py-3">
            <div className="text-xs font-semibold text-pl-gap">{labels.uncovered}</div>
            <div className="font-display text-2xl font-bold text-pl-gap">{uncovered}</div>
          </div>
          <div className="pl-glass rounded-2xl px-3.5 py-3">
            <div className="text-xs font-semibold text-pl-muted">{labels.cost}</div>
            <div className="font-display text-2xl font-bold">{money}</div>
          </div>
        </div>
        <div className="pl-card mt-3 p-3.5" style={{ borderRadius: 16 }}>
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <div className="font-display text-[15px] font-bold sm:text-base">{labels.title}</div>
            <div className="text-xs text-pl-muted">{labels.hours}</div>
          </div>
          <div className="grid gap-1.5 text-xs" style={{ gridTemplateColumns: '40px repeat(5, minmax(0, 1fr))' }}>
            <div />
            {days.map(d => (
              <div key={d} className="pb-0.5 text-center font-semibold capitalize text-pl-muted">{d}</div>
            ))}
            {WEEK.map(row => (
              <Row key={row.who} name={labels[row.who]} days={row.days} labels={labels} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-pl-ink2">
            {kinds.map(k => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px]" style={{ background: COLOURS[k] }} />
                {labels[k]}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="pl-hatch h-3 w-3 rounded-[3px]" />
              {labels.gapKey}
            </span>
          </div>
        </div>
      </div>
    </figure>
  )
}

function Row({ name, days, labels }: { name: string; days: Slot[][]; labels: HeroPreviewLabels }) {
  return (
    <>
      <div className="flex items-center text-[13px] font-semibold">{name}</div>
      {days.map((day, i) => (
        <div key={i} className="flex h-[104px] flex-col gap-0.5 overflow-hidden rounded-lg sm:h-[120px]">
          {segments(day).map((s, j) => {
            const gap = s.kind === 'gap'
            const bg = gap ? undefined : COLOURS[s.kind as Kind]
            return (
              <div
                key={j}
                className={`flex min-h-0 items-center justify-center text-center text-[10px] font-bold leading-tight sm:text-[11px] ${gap ? 'pl-hatch' : ''}`}
                style={{ flex: `${s.hours} 1 0`, ...(bg ? { background: bg, color: textOn(bg) } : {}) }}
              >
                {s.hours >= 2.5 ? (gap ? labels.gap : labels[s.kind as Kind]) : ''}
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}
