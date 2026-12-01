'use client'

import { useTheme } from '@/components/ThemeProvider'
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

interface ThemeToggleProps {
  className?: string
}

export default function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const t = useTranslations('common')

  return (
    <button
      onClick={toggleTheme}
      className={className || 'bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-full px-3.5 py-1.5 text-sm font-medium text-primary dark:text-primary-dark shadow-sm hover:shadow-md flex items-center gap-1.5'}
    >
      {theme === 'dark' ? (
        <SunIcon className="w-4 h-4" />
      ) : (
        <MoonIcon className="w-4 h-4" />
      )}
      <span>{theme === 'dark' ? t('light') : t('dark')}</span>
    </button>
  )
}
