import type { Metadata } from 'next'
import Link from 'next/link'
import { Fredoka, Shantell_Sans } from 'next/font/google'
import BrandMark from '@/components/BrandMark'
import HomeCta from '@/components/home/HomeCta'
import ThemeSwitch from '@/components/home/ThemeSwitch'
import SiteFooter from '@/components/SiteFooter'
import { torn, commonsThumb } from '@/components/home/torn'
import { pageMetadata } from '@/lib/seo'
import { siteConfig } from '@/lib/site'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'
import '@/styles/home/home.css'

// Fredoka for the page; Shantell Sans, a marker hand, only on the post-its.
const fredoka = Fredoka({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap', variable: '--font-fredoka' })
const shantell = Shantell_Sans({ subsets: ['latin'], weight: ['400', '800'], display: 'swap', variable: '--font-shantell' })

type Home = typeof enMessages.home
const homeByLocale: Record<string, Home> = { en: enMessages.home, fr: frMessages.home as Home }
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const h = homeByLocale[locale]
  return pageMetadata({ locale, path: '', title: h.metaTitle, description: h.metaDescription })
}

/** Torn edges, fixed per sheet so the server and the browser agree. */
const TEAR = {
  hero: torn(11, ['top', 'right', 'bottom', 'left'], 7),
  week: torn(23, ['bottom'], 9),
  step: [torn(31, ['top', 'right', 'bottom', 'left'], 5), torn(37, ['top', 'right', 'bottom', 'left'], 5), torn(41, ['top', 'right', 'bottom', 'left'], 5)],
  month: torn(47, ['top', 'right', 'bottom', 'left'], 6),
  privacy: torn(53, ['top', 'bottom'], 10),
  close: torn(59, ['top', 'bottom'], 12),
}

/** The stand-in photograph, hotlinked from Wikimedia Commons (credited in the footer). */
const SUNSET = '6/65/Mother_holding_child_while_walking_through_a_field_during_golden_hour_undefined.jpg'

/** Real captures from the app, per language (public/home/<locale>/). Sizes are the 2x files. */
const SHOT = {
  planner: { w: 2880, h: 1444 },
  start: { w: 1252, h: 1358 },
  day: { w: 642, h: 1002 },
  share: { w: 872, h: 344 },
  month: { w: 2016, h: 1322 },
}

function Shot({ locale, name, alt, priority = false }: { locale: string; name: keyof typeof SHOT; alt: string; priority?: boolean }) {
  const { w, h } = SHOT[name]
  return (
    // Static export has no image optimiser; these are already sized webp captures.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/home/${locale}/${name}.webp`}
      alt={alt}
      width={w / 2}
      height={h / 2}
      className="hm-shot"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  )
}

function Tick() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--color-band)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function HomePage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const h = homeByLocale[locale]
  const name = siteConfig.name

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url: `${siteConfig.url}/${locale}`,
    description: h.metaDescription,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    inLanguage: locale === 'fr' ? 'fr-FR' : 'en-GB',
    offers: { '@type': 'Offer', price: '0', priceCurrency: locale === 'fr' ? 'EUR' : 'GBP' },
  }

  return (
    <div className={`hm ${fredoka.variable} ${shantell.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <a href="#start" className="pl-skip">{h.skip}</a>

      <main>
      <div className="container hm-hero">
        <div className="hm-sheet hm-hero-sheet">
          <div className="hm-paper hm-hero-paper" style={{ ['--tear' as string]: TEAR.hero }}>
            <header>
              <nav aria-label={h.nav.label} className="hm-nav">
                <Link href={`/${locale}`} aria-label={fill(h.nav.home, { name })} className="hm-wordmark">
                  <BrandMark size={36} />
                  <span>{name}</span>
                </Link>
                <a href="#how" className="hm-link hm-link--wide">{h.nav.how}</a>
                <a href="#privacy" className="hm-link hm-link--wide">{h.nav.privacy}</a>
                <Link href={`/${locale}/boards`} className="hm-link">{h.nav.plans}</Link>
                <ul aria-label={h.nav.language} className="hm-seg">
                  {(['en', 'fr'] as const).map(code => (
                    <li key={code}>
                      <a
                        href={`/${code}`}
                        lang={code}
                        hrefLang={code}
                        aria-current={code === locale ? 'page' : undefined}
                        aria-label={code === 'en' ? 'English' : 'Français'}
                      >
                        {code.toUpperCase()}
                      </a>
                    </li>
                  ))}
                </ul>
                <ThemeSwitch toDark={h.nav.toDark} toLight={h.nav.toLight} />
                <Link href={`/${locale}/calendar`} className="hm-btn hm-btn--primary hm-btn--sm">{h.nav.start}</Link>
              </nav>
            </header>

            <div id="start" tabIndex={-1} className="hm-hero-grid outline-none">
              <h1 id="hero-title">{h.heroTitle}</h1>
              <div className="hm-hero-side">
                <p className="lead">{h.heroText}</p>
                <div className="hm-actions">
                  <HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="hm-btn hm-btn--primary" />
                  <Link href={`/${locale}/demo`} className="hm-btn">{h.ctaExample}</Link>
                </div>
              </div>
            </div>
          </div>
        </div>

          <div className="hm-week">
            <div className="hm-sheet">
              <div className="hm-frame" style={{ ['--tear' as string]: TEAR.week }}>
                <picture>
                  {/* Phones get the planner as it looks on a phone; the full week is unreadable that small. */}
                  <source media="(max-width: 40rem)" srcSet={`/home/${locale}/phone.webp`} width={390} height={844} />
                  <Shot locale={locale} name="planner" alt={h.shots.week} priority />
                </picture>
              </div>
            </div>
            <aside className="hm-note hm-note--yellow hm-note--gap" aria-labelledby="note-gap">
              <span className="hm-pin hm-pin--1" aria-hidden="true" />
              <h2 id="note-gap">{h.notes.gapsTitle}</h2>
              <p>{h.notes.gapsText}</p>
            </aside>
            <aside className="hm-note hm-note--pink hm-note--cost" aria-labelledby="note-cost">
              <span className="hm-pin hm-pin--2" aria-hidden="true" />
              <h2 id="note-cost">{h.notes.costTitle}</h2>
              <p>{h.notes.costText}</p>
            </aside>
          </div>
          <p className="hm-terms">{h.noSignup}</p>

          <section id="how" aria-labelledby="how-title" className="hm-section">
            <h2 id="how-title">{h.how.title}</h2>
            <ol className="hm-steps">
              {h.how.steps.map((s, i) => {
                const shot = (['start', 'day', 'share'] as const)[i]
                return (
                  <li key={s.title} className="hm-step">
                    <div className="hm-sheet">
                      <div className="hm-frame" style={{ ['--tear' as string]: TEAR.step[i] }}>
                        <Shot locale={locale} name={shot} alt={h.shots[shot]} />
                      </div>
                    </div>
                    <div className="hm-step-text">
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-labelledby="why-title" className="hm-section hm-why">
            <div className="hm-why-text">
              <h2 id="why-title">{h.why.title}</h2>
              <div className="hm-note hm-note--blue">
                <span className="hm-pin hm-pin--3" aria-hidden="true" />
                <h3>{h.notes.kidsTitle}</h3>
                <p>{h.notes.kidsText}</p>
              </div>
            </div>
            <div className="hm-sheet">
              <div className="hm-frame" style={{ ['--tear' as string]: TEAR.month }}>
                <Shot locale={locale} name="month" alt={h.shots.month} />
              </div>
            </div>
          </section>

          <section id="privacy" aria-labelledby="privacy-title" className="hm-section hm-privacy">
            <div className="hm-sheet">
              <div className="hm-paper" style={{ ['--tear' as string]: TEAR.privacy }}>
                <div>
                  <h2 id="privacy-title">{h.privacy.title}</h2>
                  <p>{h.privacy.text}</p>
                  <p><Link href={`/${locale}/privacy`}>{h.privacy.link}</Link></p>
                </div>
                <ul className="hm-ticks">
                  {h.privacy.badges.map(b => (
                    <li key={b}><Tick />{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
      </div>

      <section aria-labelledby="final-title" className="hm-close">
        <div className="hm-sheet">
          <div className="hm-paper" style={{ ['--tear' as string]: TEAR.close }}>
            <div className="hm-close-photo" data-slot="close" data-kind="photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={commonsThumb(SUNSET, 1280)}
                srcSet={[960, 1280, 1920].map(w => `${commonsThumb(SUNSET, w)} ${w}w`).join(', ')}
                sizes="100vw"
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="hm-close-scrim" aria-hidden="true" />
            <div className="container hm-close-body">
              <h2 id="final-title">{h.final.title}</h2>
              <p>{h.final.text}</p>
              <div>
                <HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="hm-btn" />
              </div>
            </div>
          </div>
        </div>
      </section>
      </main>

      <SiteFooter variant="home" />
    </div>
  )
}
