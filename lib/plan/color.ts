function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 0.5
  const n = parseInt(m[1], 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const DARK = '#16201F'
const DEEP = '#050807'
const LIGHT = '#FFFFFF'

/**
 * Whichever of white or near-black reads better on this colour. Mid-tones
 * (ochre, burnt orange) where neither reaches 4.5:1 get an even deeper ink, so
 * small labels on blocks always pass.
 */
export function textOn(bg: string): string {
  const light = contrastRatio(bg, LIGHT), dark = contrastRatio(bg, DARK)
  const best = light >= dark ? LIGHT : DARK
  if (Math.max(light, dark) >= 4.5) return best
  return contrastRatio(bg, DEEP) > light ? DEEP : LIGHT
}
