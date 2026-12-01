import type { Person, PlanV2 } from './types'

/**
 * Colours for children. Each takes white text at 4.5:1 or better and stays
 * visible on the dark theme. They are deliberately different from the
 * starter activity colours so a child is never mistaken for an activity.
 */
export const PERSON_COLOURS = ['#0F6B63', '#B3245E', '#B4400E', '#6D3FC0', '#1F56C4', '#4B6B12', '#8A5A00', '#3D4A5C'] as const

/** The child's chosen colour, or one from the palette by position. */
export function personColor(plan: Pick<PlanV2, 'people'>, id: string): string {
  const i = plan.people.findIndex(p => p.id === id)
  const p = plan.people[i]
  if (p?.color) return p.color
  return PERSON_COLOURS[Math.max(0, i) % PERSON_COLOURS.length]
}

/** The first palette colour no other child uses yet. */
export function nextPersonColor(people: Person[]): string {
  const used = new Set(people.map((p, i) => p.color || PERSON_COLOURS[i % PERSON_COLOURS.length]))
  return PERSON_COLOURS.find(c => !used.has(c)) || PERSON_COLOURS[people.length % PERSON_COLOURS.length]
}

/**
 * Short labels that tell children apart: "A" and "L", or "Ame" and "Ama" when
 * names share a start. Identical names get a number ("Sam 1", "Sam 2").
 */
export function shortLabels(names: string[]): string[] {
  const clean = names.map(n => n.trim())
  return clean.map((name, i) => {
    if (!name) return String(i + 1)
    const same = clean.filter(n => n.toLowerCase() === name.toLowerCase())
    if (same.length > 1) {
      const nth = clean.slice(0, i + 1).filter(n => n.toLowerCase() === name.toLowerCase()).length
      return `${firstWord(name).slice(0, 3)} ${nth}`
    }
    for (let k = 1; k <= Math.min(name.length, 4); k++) {
      const pre = name.slice(0, k).toLowerCase()
      if (!clean.some((other, j) => j !== i && other.toLowerCase().startsWith(pre))) return cap(name.slice(0, k))
    }
    return cap(name.slice(0, 4))
  })
}

const firstWord = (s: string) => s.split(/\s+/)[0]
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
