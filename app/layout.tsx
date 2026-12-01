import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import Auth0Provider from '@/components/Auth0Provider'
import { BmcWidget } from '@/components/BmcWidget'
import { isIndexable, siteConfig } from '@/lib/site'
import enMessages from '@/messages/en.json'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
  variable: '--font-display',
})

const seo = enMessages.seo
const siteUrl = siteConfig.url

// Sets the theme before first paint so there is no flash of the wrong one.
const themeScript = `(function(){try{var p=localStorage.getItem('campCalendarTheme');var d=p==='dark'||((!p||p==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){}})()`

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  keywords: seo.keywords,
  openGraph: {
    title: seo.ogTitle,
    description: seo.ogDescription,
    type: 'website',
    locale: 'en_GB',
  },
  robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  metadataBase: new URL(siteUrl),
  alternates: { canonical: '/' },
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.webmanifest',
}

const auth0Domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN || ''
const auth0ClientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || ''
const auth0Audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="stylesheet" href="https://cdn-uicons.flaticon.com/uicons-regular-rounded/css/uicons-regular-rounded.css" />
        <link rel="alternate" hrefLang="en" href="/en/" />
        <link rel="alternate" hrefLang="fr" href="/fr/" />
        <link rel="alternate" hrefLang="x-default" href="/en/" />
        <meta name="keywords" content="Breeze, parents holiday planner, school holiday planner, camp planner, activity scheduler, childcare planner, holiday planner" />
      </head>
      <body className={`${inter.className} ${display.variable} bg-page dark:bg-page-dark text-primary dark:text-primary-dark min-h-screen`}>
        <ThemeProvider>
          <Auth0Provider domain={auth0Domain} clientId={auth0ClientId} audience={auth0Audience}>
            {children}
          </Auth0Provider>
        </ThemeProvider>
        <BmcWidget />
      </body>
    </html>
  )
}
