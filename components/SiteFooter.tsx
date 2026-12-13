'use client'

import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { isLocale, rememberLocale } from '@/lib/i18n'
import { siteConfig } from '@/lib/site'

/** The home page photograph's credit (CC BY 2.0 asks for it). */
export const HOME_PHOTO_CREDIT = {
  author: 'Shixart1985',
  page: 'https://commons.wikimedia.org/wiki/File:Mother_holding_child_while_walking_through_a_field_during_golden_hour_undefined.jpg',
  licence: 'CC BY 2.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
}

/**
 * The one footer, on every page under /en and /fr. The app pages get a slim
 * strip in the planner colours from the locale layout; the home page renders
 * the linen-desk variant itself, inside its .hm wrapper.
 */
export default function SiteFooter({ variant = 'app' }: { variant?: 'app' | 'home' }) {
  const t = useTranslations('footer')
  const { locale } = useParams() as { locale: string }
  const pathname = usePathname() || ''
  const isHome = pathname.replace(/\/$/, '') === `/${locale}`
  const otherPath = '/' + t('otherLangCode') + pathname.replace(new RegExp(`^/${locale}`), '')
  const year = new Date().getFullYear()

  const links = (
    <ul className="footer-links m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-1 p-0">
      <li><Link href={`/${locale}/privacy`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('privacy')}</Link></li>
      <li><Link href={`/${locale}/terms`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('terms')}</Link></li>
      <li><Link href={`/${locale}/demo`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('example')}</Link></li>
      <li><Link href={`/${locale}/boards`} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('plans')}</Link></li>
      <li><a href={otherPath} lang={t('otherLangCode')} hrefLang={t('otherLangCode')} onClick={() => { const code = t('otherLangCode'); if (isLocale(code)) rememberLocale(code) }} className="inline-block py-2.5 underline-offset-4 hover:underline">{t('otherLang')}</a></li>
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

  // The home page draws its own footer inside its themed wrapper (variant="home").
  if (isHome && variant === 'app') return null

  if (variant === 'home') {
    return (
      <footer aria-label={t('label')} className="hm-footer print:hidden">
        <div className="hm-footer-inner">
          <p className="hm-footer-mark">{siteConfig.name}</p>
          {links}
          <p className="hm-footer-small">
            © {year} {siteConfig.name} · {t('madeBy')}
          </p>
          <p className="hm-footer-small" data-credits>
            {t('photo')}{' '}
            <a href={HOME_PHOTO_CREDIT.page} target="_blank" rel="noopener noreferrer">{HOME_PHOTO_CREDIT.author}</a>,{' '}
            <a href={HOME_PHOTO_CREDIT.licenceUrl} target="_blank" rel="noopener noreferrer">{HOME_PHOTO_CREDIT.licence}</a>, Wikimedia Commons
          </p>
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
