'use client'

import { useAuth0 } from '@auth0/auth0-react'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/components/AuthProvider'
import AgeGate from '@/components/AgeGate'
import { ageBlocked, ageConfirmed } from '@/lib/age'

interface AuthButtonProps {
  variant?: 'light' | 'dark' | 'accent'
}

export default function AuthButton({ variant = 'light' }: AuthButtonProps) {
  const { user, isLoading, logout } = useAuth()
  const { loginWithRedirect } = useAuth0()
  const t = useTranslations('auth')
  const params = useParams() as { locale?: string }
  const locale = params.locale || 'en'
  const [asking, setAsking] = useState(false)
  if (isLoading) {
    return (
      <div className="w-20 h-9 rounded-lg bg-white/10 animate-pulse" />
    )
  }

  const baseClasses = {
    light: 'bg-white/10 hover:bg-white/20 text-white',
    dark: 'bg-black/10 hover:bg-black/20 text-primary dark:bg-white/10 dark:hover:bg-white/20 dark:text-white',
    accent: 'bg-accent hover:bg-accent-hover text-white',
  }

  const signIn = () => {
    const redirectUri = `${window.location.origin}/auth/callback`
    loginWithRedirect({
      appState: { returnTo: `/${locale}/boards` },
      authorizationParams: {
        redirect_uri: redirectUri,
        scope: 'openid profile email',
      },
    })
  }

  if (!user) {
    return (
      <>
        <button
          type="button"
          className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors ${baseClasses[variant]}`}
          onClick={() => (ageConfirmed() && !ageBlocked() ? signIn() : setAsking(true))}
        >
          {t('signIn')}
        </button>
        {asking && (
          <AgeGate
            onPass={() => { setAsking(false); signIn() }}
            onFail={() => { /* the blocked message stays until closed */ }}
            onCancel={() => setAsking(false)}
          />
        )}
      </>
    )
  }

  return (
    <button
      className={`p-2 rounded-lg transition-colors ${baseClasses[variant]}`}
      onClick={() => logout()}
      title={`${user.email} — ${t('signOut')}`}
      aria-label={t('signOut')}
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
    </button>
  )
}
