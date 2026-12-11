'use client'

import { useEffect } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import Link from 'next/link'
import { Icon } from '@/components/planner/ui'
import BasicFooter from '@/components/BasicFooter'

export default function AuthCallbackPage() {
  const { isLoading, isAuthenticated, error } = useAuth0()

  useEffect(() => {
    if (error) {
      console.error('Auth0 callback error:', error)
    }
  }, [error])

  if (error) {
    return (
      <>
      <main className="min-h-screen bg-page dark:bg-page-dark flex items-center justify-center px-6">
        <div className="bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl p-6 max-w-md w-full shadow-xl text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center">
            <Icon name="alert" size={24} className="text-rose-600 dark:text-rose-400" />
          </div>
          <h1 className="text-lg font-semibold text-primary dark:text-primary-dark mb-2">Sign-in failed</h1>
          <p className="text-sm text-muted dark:text-muted-dark mb-4">
            {error.message || 'Something went wrong during sign in. Please try again.'}
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent-hover transition-colors"
          >
            Back to home
          </Link>
        </div>
      </main>
      <BasicFooter />
      </>
    )
  }

  return (
    <>
    <main className="min-h-screen bg-page dark:bg-page-dark flex items-center justify-center px-6">
      <div className="text-center">
        <div className="relative h-12 w-12 mx-auto mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-blue-200 dark:border-blue-900" />
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 dark:border-t-blue-400 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <p className="text-primary dark:text-primary-dark">Signing you in…</p>
      </div>
    </main>
    <BasicFooter />
    </>
  )
}
