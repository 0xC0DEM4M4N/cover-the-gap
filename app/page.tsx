import type { Metadata } from 'next'
import { defaultLocale, locales } from '@/lib/i18n'

export const metadata: Metadata = {
  // `/` only redirects; the language pages are the canonical entry points.
  robots: { index: false, follow: false },
}

const languageNames: Record<string, string> = {
  en: 'English',
  fr: 'Français',
}

/**
 * `/` has no language of its own, so it sends the visitor to the best one:
 * an explicit choice saved in the browser, then the browser's own language,
 * then English. The inline script runs while the HTML is parsed, before
 * anything paints, so there is no language splash screen to click through.
 */
const redirectScript = `(function(){var supported=${JSON.stringify(locales)};var chosen=null;try{var stored=localStorage.getItem('locale');if(stored&&supported.indexOf(stored)!==-1)chosen=stored;}catch(e){}if(!chosen){var langs=(navigator.languages&&navigator.languages.length)?navigator.languages:[navigator.language||''];for(var i=0;i<langs.length;i++){var code=String(langs[i]).split('-')[0].toLowerCase();if(supported.indexOf(code)!==-1){chosen=code;break;}}}if(!chosen)chosen='${defaultLocale}';location.replace('/'+chosen+location.search+location.hash);})()`

export default function RootRedirect() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      {/* Only people with JavaScript off see this; everyone else is redirected before paint. */}
      <noscript>
        <main className="pl-page flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="m-0 font-display text-3xl font-bold">Covered</h1>
          <p className="m-0 flex gap-6 text-lg">
            {locales.map(code => (
              <a key={code} href={`/${code}`} lang={code} hrefLang={code} className="font-semibold underline underline-offset-4">
                {languageNames[code] || code}
              </a>
            ))}
          </p>
        </main>
      </noscript>
    </>
  )
}
