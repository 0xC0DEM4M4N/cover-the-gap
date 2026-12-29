'use client'

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { textOn } from '@/lib/plan/color'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gap'

const variants: Record<Variant, string> = {
  primary: 'bg-pl-accent text-pl-onaccent hover:brightness-110',
  secondary: 'bg-pl-surface text-pl-ink border border-pl-field hover:bg-pl-subtle',
  ghost: 'bg-transparent text-pl-ink hover:bg-pl-subtle',
  danger: 'bg-pl-surface text-pl-gap border border-pl-gapedge hover:bg-pl-gapbg',
  gap: 'bg-pl-gap text-pl-surface hover:brightness-110',
}

export function Button({ variant = 'secondary', className = '', size = 'md', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'min-h-[36px] px-3 text-[13px]' : 'min-h-[44px] px-4 text-sm'
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${sz} ${variants[variant]} ${className}`}
    />
  )
}

/** Accessible modal: labelled, traps focus, closes on Escape or backdrop click, restores focus. */
export function Dialog({ title, onClose, children, footer, wide = false }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const t = useTranslations('common')
  // Kept in a ref so a re-render of the page behind never moves the focus.
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') || []).filter(x => !x.hasAttribute('disabled'))
    ;(focusables()[0] || el)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return }
      if (e.key !== 'Tab') return
      const f = focusables()
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); previous?.focus?.() }
  }, [])
  return (
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`pl-card w-full ${wide ? 'sm:max-w-[640px]' : 'sm:max-w-[460px]'} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-[22px] p-5 sm:p-6 text-pl-ink`}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 id={titleId} className="font-display text-xl font-bold m-0">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t('close')} className="w-11 h-11 -mr-2 -mt-1 rounded-lg flex items-center justify-center hover:bg-pl-subtle">
            <Icon name="close" />
          </button>
        </div>
        {children}
        {footer && <div className="mt-6 flex flex-wrap gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>
      {children(id)}
      {hint && <p className="m-0 text-xs text-pl-muted">{hint}</p>}
    </div>
  )
}

export const inputClass = 'min-h-[44px] w-full box-border rounded-[10px] border border-pl-field bg-pl-surface px-3 text-[15px] text-pl-ink'

export function Swatch({ color, gap = false, size = 12 }: { color?: string; gap?: boolean; size?: number }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded ${gap ? 'pl-hatch' : ''}`} style={{ width: size, height: size, ...(gap ? {} : { background: color }) }} />
}

const paths: Record<string, ReactNode> = {
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chevronLeft: <path d="M15 18l-6-6 6-6" />,
  chevronRight: <path d="M9 18l6-6-6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>,
  print: <><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v8H6z" /></>,
  trash: <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />,
  edit: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />,
  folder: <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
  calendar: <><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  hand: <><path d="M20.8 5.6a5.3 5.3 0 0 0-7.6 0L12 6.9l-1.200-1.300a5.300 5.300 0 0 0-7.600 7.500L12 21l8.800-7.900a5.300 5.300 0 0 0 0-7.500z" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" /><path d="M10 20a2.200 2.200 0 0 0 4 0" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  compare: <path d="M4 4h7v16H4zM13 4h7v16h-7z" />,
}

export function Icon({ name, size = 20, className = '' }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {paths[name]}
    </svg>
  )
}

/** Visually hidden but read by screen readers. */
export function SrOnly({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>
}

/** A child's colour as a small round dot, next to their name. */
export function PersonDot({ color, size = 10 }: { color: string; size?: number }) {
  // The faint ring keeps very pale colours visible on light backgrounds.
  return <span aria-hidden="true" className="inline-block flex-none rounded-full" style={{ width: size, height: size, background: color, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.18)' }} />
}

/** A child's short label ("M", "Ame") on their colour. */
export function PersonTag({ color, label, className = '' }: { color: string; label: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] px-1 text-[10px] font-bold leading-none ${className}`} style={{ background: color, color: textOn(color) }}>
      {label}
    </span>
  )
}
