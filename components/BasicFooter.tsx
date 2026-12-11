import { siteConfig } from '@/lib/site'

/**
 * The footer for the few pages outside /en and /fr (the 404 page, the sign-in
 * return page, the root redirect): the same links, in both languages.
 */
export default function BasicFooter() {
  const year = new Date().getFullYear()
  const a = 'inline-block py-2.5 underline-offset-4 hover:underline'
  return (
    <footer aria-label="Footer" className="pl-page border-t border-pl-line px-6 py-2 text-sm text-pl-ink2" style={{ backgroundAttachment: 'scroll' }}>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-5">
        <span>© {year} {siteConfig.name}</span>
        <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
          <li><a className={a} href="/en/privacy">Privacy</a></li>
          <li><a className={a} href="/en/terms">Terms</a></li>
          <li><a className={a} href="/fr/privacy" lang="fr" hrefLang="fr">Confidentialité</a></li>
          <li><a className={a} href="/fr/terms" lang="fr" hrefLang="fr">Conditions</a></li>
          <li>
            <a className={`${a} font-semibold underline`} href={siteConfig.buyMeACoffeeUrl} target="_blank" rel="noopener noreferrer" aria-label="Buy me a coffee (opens in a new tab)">
              <span aria-hidden="true">☕ </span>Buy me a coffee
            </a>
          </li>
        </ul>
      </div>
    </footer>
  )
}
