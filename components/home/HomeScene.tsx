'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { startHome, type HomeMotion, type MotionWords } from '@/lib/home/motion'
import { currentSeason, seasonScript, type Season } from '@/lib/home/season'
import SceneArt from './SceneArt'

/** Wraps the page: picks the season, starts the motion, and holds the pause button. */
export default function HomeScene({ built, className, words, artWords, pauseLabel, playLabel, stage, children, footer }: {
  built: Season
  className: string
  words: MotionWords
  artWords: { nobody: string; jo: string }
  pauseLabel: string
  playLabel: string
  /** What sits on top of the scene: menu, opening words, captions, the day bar. */
  stage: ReactNode
  children: ReactNode
  footer: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const motion = useRef<HomeMotion | null>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = root.current!
    el.dataset.season = currentSeason()
    motion.current = startHome(el, words)
    return () => { motion.current?.stop(); motion.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={root} className={`pg b ${className}`} data-season={built} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: seasonScript }} />
      <noscript><style>{'.b .scene{height:100svh}'}</style></noscript>
      <main>
      <div className="scene" data-scene>
        <div className="stage" data-stage>
          {stage}
          <button type="button" className="pause" onClick={() => { motion.current?.setPaused(!paused); setPaused(!paused) }}>{paused ? playLabel : pauseLabel}</button>
          <SceneArt built={built} words={artWords} onLoad={() => motion.current?.refresh()} />
        </div>
      </div>
      {children}
      </main>
      {footer}
    </div>
  )
}
