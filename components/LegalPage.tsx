import Link from 'next/link'
import BrandMark from '@/components/BrandMark'
import { legalDocs, OPERATOR } from '@/lib/legal/content'
import { LEGAL_EFFECTIVE, LEGAL_VERSION, subprocessors, type Locale } from '@/lib/legal/subprocessors'
import { siteConfig } from '@/lib/site'

const labels = {
  en: { skip: 'Skip to content', home: 'Covered home page', service: 'Service', what: 'What it does', data: 'What it receives', when: 'When', policy: 'Their privacy policy', other: 'Terms of use', otherP: 'Privacy policy' },
  fr: { skip: 'Aller au contenu', home: 'Accueil Covered', service: 'Service', what: 'Rôle', data: 'Ce qu’il reçoit', when: 'Quand', policy: 'Sa politique de confidentialité', other: 'Conditions d’utilisation', otherP: 'Politique de confidentialité' },
}

/** The privacy and terms pages: plain reading, one column, in the planner's colours. */
export default function LegalPage({ kind, locale }: { kind: 'privacy' | 'terms'; locale: Locale }) {
  const doc = legalDocs[kind][locale]
  const l = labels[locale]
  const date = new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(LEGAL_EFFECTIVE))
  const otherHref = `/${locale}/${kind === 'privacy' ? 'terms' : 'privacy'}`
  return (
    <div className="pl-page min-h-screen text-pl-ink" style={{ backgroundAttachment: 'scroll' }}>
      <a href="#legal-main" className="pl-skip">{l.skip}</a>
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-5 sm:px-6">
        <Link href={`/${locale}`} aria-label={l.home} className="flex min-h-[44px] items-center gap-2.5 font-display text-xl font-bold no-underline text-pl-ink">
          <BrandMark size={32} /> {siteConfig.name}
        </Link>
        <Link href={otherHref} className="min-h-[44px] content-center text-sm font-semibold text-pl-accent underline-offset-4 hover:underline">{kind === 'privacy' ? l.other : l.otherP}</Link>
      </header>
      <main id="legal-main" tabIndex={-1} className="mx-auto max-w-3xl px-5 pb-20 pt-4 outline-none sm:px-6">
        <article className="pl-card px-6 py-8 sm:px-10 sm:py-10">
          <h1 className="m-0 font-display text-4xl font-bold leading-tight sm:text-5xl">{doc.title}</h1>
          <p className="mt-3 text-sm text-pl-muted">{doc.updated.replace('{date}', date).replace('{version}', LEGAL_VERSION)}</p>
          <p className="mt-6 max-w-[65ch] text-[17px] leading-relaxed">{doc.intro}</p>
          {doc.sections.map(s => (
            <section key={s.heading} className="mt-10">
              <h2 className="m-0 font-display text-2xl font-bold">{s.heading}</h2>
              {s.paragraphs?.map(p => <p key={p} className="mt-3 max-w-[65ch] text-[16px] leading-relaxed">{withEmailLink(p)}</p>)}
              {s.list && (
                <ul className="mt-3 flex max-w-[65ch] list-disc flex-col gap-2 pl-5 text-[16px] leading-relaxed">
                  {s.list.map(i => <li key={i}>{i}</li>)}
                </ul>
              )}
              {s.services && (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-pl-line text-sm text-pl-muted">
                        <th scope="col" className="py-2 pr-4 font-semibold">{l.service}</th>
                        <th scope="col" className="py-2 pr-4 font-semibold">{l.what}</th>
                        <th scope="col" className="py-2 pr-4 font-semibold">{l.data}</th>
                        <th scope="col" className="py-2 font-semibold">{l.when}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subprocessors.map(sp => (
                        <tr key={sp.name} className="border-b border-pl-line align-top">
                          <th scope="row" className="py-3 pr-4 font-semibold">
                            <a href={sp.url} className="text-pl-accent underline underline-offset-4" target="_blank" rel="noopener noreferrer" aria-label={`${sp.name}: ${l.policy}`}>{sp.name}</a>
                          </th>
                          <td className="py-3 pr-4">{sp.purpose[locale]}</td>
                          <td className="py-3 pr-4">{sp.data[locale]}</td>
                          <td className="py-3">{sp.when[locale]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </article>
      </main>
    </div>
  )
}

/** Turns the contact address in a paragraph into a mailto link. */
function withEmailLink(text: string) {
  const parts = text.split(OPERATOR.email)
  return parts.flatMap((part, i) =>
    i === 0 ? [part] : [<a key={i} href={`mailto:${OPERATOR.email}`} className="underline underline-offset-2">{OPERATOR.email}</a>, part],
  )
}
