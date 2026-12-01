'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { listSaves, loadCurrent } from '@/lib/plan/storage'

/** "Start a plan" for new visitors, "Open your plan" once there is one in this browser. */
export default function HomeCta({ locale, startLabel, openLabel, className }: {
  locale: string
  startLabel: string
  openLabel: string
  className?: string
}) {
  const [hasPlan, setHasPlan] = useState(false)

  useEffect(() => {
    try {
      setHasPlan(Boolean(loadCurrent()) || listSaves().length > 0)
    } catch { /* storage blocked: treat as new */ }
  }, [])

  return (
    <Link href={`/${locale}/calendar`} className={className}>
      {hasPlan ? openLabel : startLabel}
    </Link>
  )
}
