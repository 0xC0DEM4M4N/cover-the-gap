'use client'

import { useParams } from 'next/navigation'
import { PlanProvider } from '@/components/planner/PlanProvider'
import Planner from '@/components/planner/Planner'

export default function CalendarPage() {
  const { locale } = useParams()
  return (
    <PlanProvider>
      <Planner locale={String(locale)} />
    </PlanProvider>
  )
}
