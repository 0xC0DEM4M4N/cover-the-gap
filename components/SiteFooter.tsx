'use client'

import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { siteConfig } from '@/lib/site'

/**
 * The one footer, on every page. The home page gets the exercise-book look;
 * the app pages get a slim strip in the planner colours.
 */
export default function SiteFooter() {
  const t = useTranslations('footer')
  const { locale } = useParams() as { locale: string }
  const pathname = usePathname() || ''
  const isHome = pathname.replace(/\/$/, '') === `/${locale}`
  const otherPath = '/' + t('otherLangCode') + pathname.replace(new RegExp(`^/${locale}`), '')
  const year = new Date().getFullYear()

  const links = (
    <ul className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-1 p-0">
      {isHome && <li><a href="#privacy" className="inline-block py-2.5 underline-offset-4 hover:underline">{t('privacy')}</a></li>}
      <li><Link href={`/${locale}/demo`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('example')}</Link></li>
      <li><Link href={`/${locale}/boards`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('plans')}</Link></li>
      <li><a href={otherPath} lang={t('otherLangCode')} hrefLang={t('otherLangCode')} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('otherLang')}</a></li>
      <li>
        <a
          href={siteConfig.buyMeACoffeeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('coffeeLabel')}
          className="inline-block py-2.5 font-semibold underline underline-offset-4"
        >
          <span aria-hidden="true">☕ </span>{t('coffee')}
        </a>
      </li>
    </ul>
  )

  if (isHome) {
    return (
      <footer aria-label={t('label')} className="lp border-t-2 border-[var(--lp-ink)] print:hidden">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-7 py-4 text-[15px]">
          <span>© {year} {siteConfig.name} · {t('madeBy')}</span>
          {links}
        </div>
      </footer>
    )
  }

  return (
    <footer aria-label={t('label')} className="pl-page border-t border-pl-line print:hidden" style={{ backgroundAttachment: 'scroll' }}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 px-4 py-1 text-sm text-pl-ink2 sm:px-6">
        <span>© {year} {siteConfig.name}</span>
        {links}
      </div>
    </footer>
  )
}
