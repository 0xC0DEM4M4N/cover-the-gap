import Link from 'next/link'
import { siteConfig } from '@/lib/site'
import BasicFooter from '@/components/BasicFooter'

export const metadata = { title: `Page not found · ${siteConfig.name}`, robots: { index: false } }

export default function NotFound() {
  return (
    <div className="pl-page flex min-h-screen flex-col">
      <main className="mx-auto flex max-w-xl flex-1 flex-col justify-center px-6 py-16">
        <h1 className="font-display text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-pl-ink2" lang="fr">Page introuvable.</p>
        <p className="mt-4 text-pl-ink2">That page isn&apos;t here. It may have moved, or the link may be wrong.</p>
        <p className="mt-6 flex flex-wrap gap-4">
          <Link href="/en" className="inline-flex min-h-[44px] items-center rounded-full bg-pl-accent px-5 font-semibold text-pl-onaccent">Go to the home page</Link>
          <Link href="/fr" lang="fr" className="inline-flex min-h-[44px] items-center px-2 underline">Retour à l&apos;accueil</Link>
        </p>
      </main>
      <BasicFooter />
    </div>
  )
}
