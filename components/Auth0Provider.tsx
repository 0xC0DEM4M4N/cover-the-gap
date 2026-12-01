'use client'

import { Auth0Provider as Auth0SdkProvider } from '@auth0/auth0-react'
import { useRouter } from 'next/navigation'
import { type ReactNode } from 'react'

interface Auth0ProviderProps {
  children: ReactNode
  domain: string
  clientId: string
  audience?: string
}

export default function Auth0Provider({ children, domain, clientId, audience }: Auth0ProviderProps) {
  const router = useRouter()

  return (
    <Auth0SdkProvider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        audience,
        scope: 'openid profile email',
      }}
      cacheLocation="localstorage"
      useRefreshTokens
      onRedirectCallback={(appState) => {
        router.push(appState?.returnTo || '/en/boards')
      }}
    >
      {children}
    </Auth0SdkProvider>
  )
}
