'use client'

import { useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PlanProvider } from '@/components/planner/PlanProvider'
import Planner from '@/components/planner/Planner'
import { createDemoPlan } from '@/lib/plan/demo'

export default function DemoPage() {
  const { locale } = useParams()
  const t = useTranslations('demo')
  const plan = useMemo(() => createDemoPlan({
    planName: t('planName'),
    maya: t('maya'),
    leo: t('leo'),
    camp: t('camp'),
    gym: t('gym'),
    tennis: t('tennis'),
    grandma: t('grandma'),
    swim: t('swim'),
    dad: t('dad'),
    away: t('away'),
    mumName: t('mumName'),
    dadName: t('dadName'),
  }), [t])
  return (
    <PlanProvider demoPlan={plan}>
      <Planner locale={String(locale)} />
    </PlanProvider>
  )
}
