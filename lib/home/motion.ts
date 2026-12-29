/**
 * The home page's motion. The scene reads the page's own scroll and never
 * takes it over: every position is worked out from how far down the visitor
 * is. With reduced motion the scene is one still picture.
 */
export interface MotionWords {
  /** "{time} to cover" */
  toCover: string
  allCovered: string
  play: string
  pause: string
  /** "{n} of 24 seconds" */
  seekText: string
  /** "£{n}" */
  money: string
}

export interface HomeMotion {
  setPaused: (paused: boolean) => void
  /** Call when the artwork has been swapped for the other season. */
  refresh: () => void
  stop: () => void
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 before a, 1 after b, eased in between. */
const span = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hoursText = (h: number) => (h === 0.5 ? '30 min' : h % 1 ? `${Math.floor(h)} h 30` : `${h} h`)

export function startHome(root: HTMLElement, words: MotionWords): HomeMotion {
  const scene = root.querySelector<HTMLElement>('[data-scene]')!
  const st = root.querySelector<HTMLElement>('[data-stage]')!
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const off = new AbortController()
  const on = { signal: off.signal, passive: true } as AddEventListenerOptions
  const set = (k: string, v: string | number) => st.style.setProperty(k, String(v))
  let paused = false, visible = true
  let measured = 0, clear = 0
  let raf = 0, loop = 0, last = 0
  let mx = 0, tx = 0, drift = 0

  function draw() {
    const calm = mq.matches
    const H = st.clientHeight, W = st.clientWidth
    if (W !== measured) {
      measured = W
      const intro = st.querySelector<HTMLElement>('.intro')!
      // Where the opening words end, so the sun or moon never sits behind them.
      clear = W > 760 ? intro.offsetLeft + Math.max(...Array.from(intro.querySelectorAll<HTMLElement>('h1, p'), el => el.offsetWidth)) + 24 : 0
    }
    const p = calm ? 0 : clamp(-scene.getBoundingClientRect().top / Math.max(1, scene.offsetHeight - H))
    const win = (a: number, b: number, c: number, d: number) => Math.min(span(p, a, b), 1 - span(p, c, d))

    root.querySelectorAll<HTMLElement>('[data-rv]').forEach(el => {
      const y = el.parentElement!.getBoundingClientRect().top
      el.style.setProperty('--t', calm ? '1' : span(window.innerHeight * 1.02 - y, 0, window.innerHeight * 0.55).toFixed(3))
    })
    if (!visible && !calm) return

    // The day waits at three o'clock until somebody fills the gap.
    const u = p < 0.62 ? (p / 0.62) * 0.694 : p < 0.75 ? 0.694 : 0.694 + ((p - 0.75) / 0.25) * 0.306
    set('--p', u.toFixed(4))
    set('--noon', span(u, 0.02, 0.2)); set('--gold', span(u, 0.55, 0.8)); set('--dusk', span(u, 0.86, 1))
    const arc = Math.PI * (0.16 + u * 0.78)
    set('--sx', Math.max(clear, W * (0.545 + u * 0.36) - H * 0.07).toFixed(1) + 'px')
    set('--sy', (H * (0.64 - Math.sin(arc) * 0.5)).toFixed(1) + 'px')
    const jo = span(p, 0.7, 0.755)
    set('--jo', jo)

    // Walking: one phase per person, driven by distance.
    const walk = u * 118, still = p > 0.995 || p < 0.002 || (p > 0.62 && p < 0.75)
    const gait = (c: string, ph: number, moving: boolean) => {
      set(`--${c}w`, moving ? Math.sin(ph).toFixed(3) : 0)
      set(`--${c}k1`, moving ? Math.max(0, Math.cos(ph) * 0.9 + 0.12).toFixed(3) : 0)
      set(`--${c}k2`, moving ? Math.max(0, -Math.cos(ph) * 0.9 + 0.12).toFixed(3) : 0)
    }
    gait('k', walk, !still); gait('l', walk * 1.18 + 1.1, !still)
    set('--hop', still ? 0 : (1 - Math.abs(Math.sin(walk))).toFixed(3))
    const away = Math.max(0, u - 0.865) * 420, joWalks = p > 0.755 && away === 0
    gait('o', walk * 0.8 + 0.5, joWalks)
    set('--ohop', joWalks ? (1 - Math.abs(Math.sin(walk * 0.8 + 0.5))).toFixed(3) : 0)
    set('--off', away.toFixed(2)); set('--bye', span(away, 0.5, 8).toFixed(3)); set('--bw', Math.sin(p * 260).toFixed(3))
    const wait = p > 0.6 && p < 0.735
    const look = p > 0.695 && p < 0.765 ? 1.5 * Math.sin(((p - 0.695) / 0.07) * Math.PI) : wait ? -0.7 : 0
    set('--klook', look.toFixed(3)); set('--llook', (look * 1.15).toFixed(3))
    const kids = st.querySelector<SVGElement>('[data-kids]')
    if (kids) kids.dataset.mood = wait ? 'worry' : p > 0.88 ? 'soft' : 'happy'

    set('--in', 1 - span(p, 0.015, 0.06)); set('--ck', p > 0.93 ? '#FFFDF6' : '#1E2230')
    const show = (sel: string, o: number) => {
      const el = st.querySelector<HTMLElement>(sel)
      if (!el) return
      el.style.setProperty('--o', String(o))
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden'
    }
    // Only the buttons are hidden once the words have faded: the heading stays for screen readers.
    st.querySelector<HTMLElement>('.intro .cta')!.style.visibility = p < 0.06 ? 'visible' : 'hidden'
    show('.cap-a', win(0.055, 0.075, 0.1, 0.12)); show('.cap-b', win(0.14, 0.18, 0.46, 0.5))
    show('.cap-c', win(0.6, 0.63, 0.69, 0.71)); show('.cap-d', win(0.735, 0.755, 0.83, 0.85))
    show('.cap-e', win(0.86, 0.88, 0.92, 0.935)); show('.end', calm ? 0 : span(p, 0.945, 0.98))

    // The bar at the bottom: the same day as the planner draws it.
    st.querySelectorAll<HTMLElement>('[data-from]').forEach(el => el.style.setProperty('--f', String(clamp((u - Number(el.dataset.from)) / (Number(el.dataset.to) - Number(el.dataset.from))))))
    const gr = span(p, 0.575, 0.62)
    set('--gr', gr.toFixed(3))
    st.querySelectorAll<HTMLElement>('[data-gr]').forEach(el => el.style.setProperty('--f', String(gr)))
    st.querySelectorAll<HTMLElement>('[data-jo]').forEach(el => el.style.setProperty('--f', String(jo)))
    const need = Math.max(0, Math.round((10 - (Math.min(u, 0.7) * 10 + jo * 1.5 + gr * 1.5)) * 2) / 2)
    const badge = st.querySelector<HTMLElement>('[data-need]')!
    badge.textContent = need > 0 ? words.toCover.replace('{time}', hoursText(need)) : words.allCovered
    badge.classList.toggle('ok', need === 0)
    const m = Math.round((8 + u * 10) * 12) * 5
    st.querySelector('[data-clock]')!.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  }

  const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw() }) }

  // Clouds, snow and the slight lean towards the pointer.
  function run() {
    cancelAnimationFrame(loop)
    last = 0
    if (paused || mq.matches || !visible) return
    const tick = (now: number) => {
      mx += (tx - mx) * 0.06
      drift += (Math.min(50, now - (last || now)) / 1000) * 0.35
      last = now
      set('--mx', mx.toFixed(3)); set('--d', (Math.sin(drift / 6) * 10).toFixed(3))
      set('--s1', ((drift * 26) % 30).toFixed(2)); set('--s2', ((drift * 15) % 20).toFixed(2))
      loop = requestAnimationFrame(tick)
    }
    loop = requestAnimationFrame(tick)
  }

  const onMotion = () => { root.classList.toggle('calm', mq.matches); draw(); run() }
  mq.addEventListener('change', onMotion, on)
  window.addEventListener('scroll', queue, on)
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tx = (e.clientX / window.innerWidth - 0.5) * 2 }, on)
  const size = new ResizeObserver(queue)
  size.observe(st)
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; st.classList.toggle('paused', paused || !visible); queue(); run() })
  seen.observe(scene)
  const player = startPlayer(root, words, off.signal)
  onMotion()

  return {
    setPaused(v) { paused = v; st.classList.toggle('paused', v); run() },
    refresh: draw,
    stop() { off.abort(); size.disconnect(); seen.disconnect(); player(); cancelAnimationFrame(raf); cancelAnimationFrame(loop) },
  }
}

/** "How it works": 24 seconds worked out from one clock, so it can be paused, dragged or replayed. Starts only when asked. */
function startPlayer(root: HTMLElement, words: MotionWords, signal: AbortSignal): () => void {
  const DUR = 23.5
  const h = root.querySelector<HTMLElement>('[data-hw]')!
  const q = <T extends Element = HTMLElement>(s: string) => h.querySelector<T>(s) as T
  const box = q('[data-scr]'), wk = q('[data-wk]'), big = q<HTMLButtonElement>('[data-big]'), pp = q<HTMLButtonElement>('[data-pp]'), seek = q<HTMLInputElement>('[data-seek]')
  const blocks = Array.from(h.querySelectorAll<HTMLElement>('[data-b]')).map(el => ({ el, v: el.dataset.b!.split(',').map(Number) }))
  const timed = Array.from(h.querySelectorAll<HTMLElement>('[data-in]'))
  const chapters = Array.from(h.querySelectorAll<HTMLElement>('[data-ch]'))
  const clock = (v: number) => `0:${String(Math.min(24, Math.round(v))).padStart(2, '0')}`
  let t = 0, playing = false, id = 0

  function draw() {
    const sh = span(t, 16.4, 18.2)
    box.style.setProperty('--sh', sh.toFixed(3))
    timed.forEach(e => e.style.setProperty('--i', span(t, Number(e.dataset.in), Number(e.dataset.in) + 0.5).toFixed(3)))
    q('[data-tot]').style.setProperty('--i', (span(t, 5, 5.5) * (1 - sh)).toFixed(3))
    const BW = box.clientWidth, BH = box.clientHeight, WW = wk.offsetWidth, WH = wk.offsetHeight
    let left = 0, cost = 0, full = 0
    blocks.forEach((b, i) => {
      const [x, y, z, rx, ry, rz, at, hrs, price] = b.v
      const s = b.el.parentElement!, inn = span(t, 5.6 + i * 0.09, 6.7 + i * 0.09), k = span(t, at, at + 1.25), r = 1 - k
      if (k < 0.97) left += hrs
      cost += price * span(t, at + 0.8, at + 1.3)
      full += price
      const cx = s.offsetLeft + s.offsetWidth / 2 - WW / 2, cy = s.offsetTop + s.offsetHeight / 2 - WH / 2
      const far = 1 + (1 - inn) * 1.5, arc = Math.sin(k * Math.PI) * 110
      const X = ((x / 100) * BW * far - cx + Math.sin(t * 0.8 + i) * 9) * r, Y = ((y / 100) * BH * far - cy + Math.cos(t * 0.9 + i * 1.7) * 11) * r - arc * 0.35
      b.el.style.opacity = inn > 0.02 ? '1' : '0'
      b.el.style.transform = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,${(z * r + arc).toFixed(1)}px) rotateX(${((rx + Math.sin(t * 0.7 + i) * 9) * r).toFixed(1)}deg) rotateY(${((ry + Math.sin(t * 0.6 + i * 2) * 13) * r).toFixed(1)}deg) rotateZ(${((rz + Math.cos(t * 0.6 + i) * 7) * r).toFixed(1)}deg)`
    })
    q('[data-left]').textContent = left % 1 ? `${Math.floor(left)} h 30` : `${left} h`
    q('[data-money]').textContent = words.money.replace('{n}', String(Math.round(cost)))
    const pill = q('[data-cost]')
    pill.style.setProperty('--i', (span(t, 6.8, 7.4) * (1 - sh)).toFixed(3))
    pill.classList.toggle('done', cost >= full)
    const gap = q('[data-gap]')
    gap.style.setProperty('--gp', (span(t, 12.9, 13.3) * (1 - span(t, 14.9, 15.3))).toFixed(3))
    gap.style.setProperty('--gs', Math.max(0, Math.sin((t - 13.3) * 5)).toFixed(3))
    chapters.forEach(b => {
      const a = Number(b.dataset.ch), e = Number(b.dataset.end)
      b.style.setProperty('--f', clamp((t - a) / (e - a)).toFixed(3))
      if (t >= a && t < e && (t > 0 || playing)) b.setAttribute('aria-current', 'step')
      else b.removeAttribute('aria-current')
    })
    seek.value = String(t)
    seek.setAttribute('aria-valuetext', words.seekText.replace('{n}', String(Math.round(t))))
    q('[data-tm]').textContent = `${clock(t)} / 0:24`
  }

  function play(on: boolean) {
    playing = on
    if (on && t >= DUR - 0.05) t = 0
    if (on) big.hidden = true
    pp.setAttribute('aria-label', on ? words.pause : words.play)
    q<SVGPathElement>('[data-ic]').setAttribute('d', on ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z')
    cancelAnimationFrame(id)
    let last = 0
    const tick = (now: number) => {
      if (!playing) return
      t = Math.min(DUR, t + (last ? Math.min(60, now - last) / 1000 : 0))
      last = now
      draw()
      if (t >= DUR) play(false)
      else id = requestAnimationFrame(tick)
    }
    if (on) id = requestAnimationFrame(tick)
    else draw()
  }

  /** Before the first play: the blocks in mid-air, with the days and children in place. */
  function poster() {
    t = 9.6; draw(); t = 0
    timed.forEach(e => e.style.setProperty('--i', Number(e.dataset.in) < 5 ? '1' : '0'))
    seek.value = '0'
    q('[data-tm]').textContent = '0:00 / 0:24'
    seek.setAttribute('aria-valuetext', words.seekText.replace('{n}', '0'))
    chapters.forEach(b => { b.style.setProperty('--f', '0'); b.removeAttribute('aria-current') })
  }

  big.addEventListener('click', () => { play(true); pp.focus({ preventScroll: true }) }, { signal })
  pp.addEventListener('click', () => play(!playing), { signal })
  seek.addEventListener('input', () => { t = Number(seek.value); big.hidden = true; play(false) }, { signal })
  chapters.forEach(b => b.addEventListener('click', () => { t = Number(b.dataset.ch); play(true) }, { signal }))
  const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting && playing) play(false) })
  seen.observe(h)
  const size = new ResizeObserver(() => { if (big.hidden) draw(); else poster() })
  size.observe(box)
  poster()
  return () => { playing = false; cancelAnimationFrame(id); seen.disconnect(); size.disconnect() }
}
