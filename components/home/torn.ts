/**
 * Torn paper edges for the home page's cut sheets: a clip-path polygon whose
 * chosen edges wander like a hand tear. Seeded, so the same sheet tears the
 * same way on every render (and on the server and the client alike).
 */

type Edge = 'top' | 'right' | 'bottom' | 'left'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Value noise along one edge: big slow wander plus fine fibre jitter, 0..1. */
function edgeProfile(rand: () => number, steps: number): number[] {
  const knots = Array.from({ length: Math.ceil(steps / 6) + 2 }, () => rand())
  const out: number[] = []
  for (let i = 0; i <= steps; i++) {
    const k = i / 6
    const j = Math.floor(k)
    const f = k - j
    const s = f * f * (3 - 2 * f)
    const wander = knots[j] * (1 - s) + knots[j + 1] * s
    out.push(Math.min(1, Math.max(0, wander * 0.75 + rand() * 0.25)))
  }
  return out
}

const pct = (n: number) => `${+n.toFixed(2)}%`

/**
 * A polygon() for clip-path. `amp` is how deep the tear bites, in px.
 * Untorn edges stay straight.
 */
export function torn(seed: number, edges: Edge[], amp = 7, steps = 44): string {
  const rand = rng(seed)
  const pts: string[] = []
  const has = (e: Edge) => edges.includes(e)
  const prof = (e: Edge) => (has(e) ? edgeProfile(rand, steps) : null)
  const top = prof('top'), right = prof('right'), bottom = prof('bottom'), left = prof('left')
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * 100
    pts.push(top ? `${pct(x)} calc(${(top[i] * amp).toFixed(1)}px)` : `${pct(x)} 0%`)
  }
  for (let i = 1; i <= steps; i++) {
    const y = (i / steps) * 100
    pts.push(right ? `calc(100% - ${(right[i] * amp).toFixed(1)}px) ${pct(y)}` : `100% ${pct(y)}`)
  }
  for (let i = steps - 1; i >= 0; i--) {
    const x = (i / steps) * 100
    pts.push(bottom ? `${pct(x)} calc(100% - ${(bottom[i] * amp).toFixed(1)}px)` : `${pct(x)} 100%`)
  }
  for (let i = steps - 1; i >= 1; i--) {
    const y = (i / steps) * 100
    pts.push(left ? `calc(${(left[i] * amp).toFixed(1)}px) ${pct(y)}` : `0% ${pct(y)}`)
  }
  return `polygon(${pts.join(', ')})`
}

/** Wikimedia Commons thumbnail URL for a library photo at a given width. */
export function commonsThumb(path: string, width: number): string {
  const file = path.split('/').pop() as string
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${width}px-${file}`
}
