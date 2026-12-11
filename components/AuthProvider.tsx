'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { setTokenGetter } from '@/lib/auth'
import type { AuthUser } from '@/lib/auth'
import AgeGate from '@/components/AgeGate'
import { ageConfirmed } from '@/lib/age'

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  refresh: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    user: auth0User,
    isLoading,
    isAuthenticated,
    getAccessTokenSilently,
    logout: auth0Logout,
  } = useAuth0()

  const [user, setUser] = useState<AuthUser | null>(null)
  // Signed in on a device that hasn't answered the age question yet: ask before
  // anything uses the account (no cloud calls happen while user is null).
  const [needsAge, setNeedsAge] = useState(false)

  useEffect(() => {
    setTokenGetter(async () => {
      try {
        const token = await getAccessTokenSilently()
        return token || null
      } catch {
        return null
      }
    })
  }, [getAccessTokenSilently])

  useEffect(() => {
    if (isLoading) return

    if (isAuthenticated && auth0User && auth0User.email && auth0User.sub) {
      if (ageConfirmed()) {
        setNeedsAge(false)
        setUser({ id: auth0User.sub, email: auth0User.email })
      } else {
        setNeedsAge(true)
        setUser(null)
      }
    } else {
      setNeedsAge(false)
      setUser(null)
    }
  }, [isLoading, isAuthenticated, auth0User])

  const refresh = async () => {
    // Auth0 React SDK handles token refresh automatically.
  }

  const logout = () => {
    auth0Logout({
      logoutParams: {
        returnTo: typeof window !== 'undefined' ? window.location.origin : '',
      },
    })
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, refresh, logout }}>
      {children}
      {needsAge && auth0User?.sub && auth0User.email && (
        <AgeGate
          onPass={() => { setNeedsAge(false); setUser({ id: auth0User.sub as string, email: auth0User.email as string }) }}
          onFail={() => { /* the blocked message shows first; closing it signs out */ }}
          onCancel={logout}
        />
      )}
    </AuthContext.Provider>
  )
}
