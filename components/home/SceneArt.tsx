'use client'

import { useEffect, useRef } from 'react'
import { currentSeason, type Season } from '@/lib/home/season'

const fill = (art: string, w: { nobody: string; jo: string }) => art.replace('{{nobody}}', w.nobody).replace('{{jo}}', w.jo)

/**
 * The painted scene. The built page already holds the art for the season it
 * was built in, and it is left out of the browser bundle (about 140 KB). It is
 * only fetched when the season has changed since the build, or when the page
 * is reached by a link inside the site.
 */
export default function SceneArt({ built, words, onLoad }: { built: Season; words: { nobody: string; jo: string }; onLoad: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  let html = ''
  if (typeof window === 'undefined') {
    html = fill((built === 'winter' ? require('./art/winter') : require('./art/summer')).default, words)
  }

  useEffect(() => {
    const el = ref.current
    const root = el?.closest<HTMLElement>('.pg')
    if (!el || !root) return
    const season = currentSeason()
    root.dataset.season = season
    if (el.dataset.art === season && el.firstChild) return
    let live = true
    ;(season === 'winter' ? import('./art/winter') : import('./art/summer')).then(m => {
      if (!live) return
      el.innerHTML = fill(m.default, words)
      el.dataset.art = season
      onLoad()
    }).catch(() => { /* offline: the words and the bar still work without it */ })
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={ref} className="art" data-art={built} aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
}
