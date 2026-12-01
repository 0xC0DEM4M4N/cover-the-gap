import type { Metadata } from 'next'
import Link from 'next/link'
import { Young_Serif, Atkinson_Hyperlegible } from 'next/font/google'
import BrandMark from '@/components/BrandMark'
import HeroPreview from '@/components/home/HeroPreview'
import HomeCta from '@/components/home/HomeCta'
import ThemeSwitch from '@/components/home/ThemeSwitch'
import { formatMoney } from '@/lib/plan/format'
import { siteConfig } from '@/lib/site'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'

const serif = Young_Serif({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-serif' })
const body = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], display: 'swap', variable: '--font-body' })

type Home = typeof enMessages.home
const homeByLocale: Record<string, Home> = { en: enMessages.home, fr: frMessages.home as Home }
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const h = homeByLocale[params.locale] || homeByLocale.en
  const title = `${siteConfig.name} · ${h.metaTitle}`
  return {
    title: { absolute: title },
    description: h.metaDescription,
    alternates: {
      canonical: `/${params.locale}/`,
      languages: { en: '/en/', fr: '/fr/', 'x-default': '/en/' },
    },
    openGraph: {
      title,
      description: h.metaDescription,
      type: 'website',
      url: `/${params.locale}/`,
      siteName: siteConfig.name,
      locale: params.locale === 'fr' ? 'fr_FR' : 'en_GB',
    },
    twitter: { card: 'summary', title, description: h.metaDescription },
  }
}

const NOTE_PINS = [
  'radial-gradient(circle at 35% 35%, #F57A6A, #B5281D)',
  'radial-gradient(circle at 35% 35%, #6FA0F5, #1E4FB0)',
  'radial-gradient(circle at 35% 35%, #8FD49A, #2E8A3E)',
]

function Tick() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="flex-none">
      <circle cx="12" cy="12" r="11" fill="#FFE45C" />
      <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#23263A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
    url: `${siteConfig.url}/${locale}/`,
    description: h.metaDescription,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    inLanguage: locale === 'fr' ? 'fr-FR' : 'en-GB',
    offers: { '@type': 'Offer', price: '0', priceCurrency: locale === 'fr' ? 'EUR' : 'GBP' },
  }

  return (
    <div className={`lp ${serif.variable} ${body.variable} min-h-screen`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <a href="#main" className="pl-skip">{h.skip}</a>

      <div className="lp-graph">
        <header className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7">
          <Link href={`/${locale}`} aria-label={fill(h.nav.home, { name })} className="flex items-center gap-2.5 text-[var(--lp-ink)] no-underline">
            <BrandMark size={34} />
            <span className="lp-serif text-2xl">{name}</span>
          </Link>
          <nav aria-label={h.nav.label} className="flex flex-wrap items-center gap-1 text-base">
            <a href="#how" className="hidden px-3 py-2.5 no-underline hover:underline md:inline-block">{h.nav.how}</a>
            <a href="#privacy" className="hidden px-3 py-2.5 no-underline hover:underline md:inline-block">{h.nav.privacy}</a>
            <Link href={`/${locale}/boards`} className="hidden px-3 py-2.5 no-underline hover:underline sm:inline-block">{h.nav.plans}</Link>
            <ul aria-label={h.nav.language} className="m-0 ml-1.5 flex list-none overflow-hidden rounded-full border-[1.5px] border-[var(--lp-ink)] p-0 text-sm font-bold">
              {(['en', 'fr'] as const).map(code => (
                <li key={code}>
                  <a
                    href={`/${code}/`}
                    lang={code}
                    hrefLang={code}
                    aria-current={code === locale ? 'page' : undefined}
                    aria-label={code === 'en' ? 'English' : 'Français'}
                    className={`flex min-h-[44px] items-center px-3 no-underline ${code === locale ? 'bg-[var(--lp-ink)] text-[var(--lp-paper)]' : 'text-[var(--lp-ink)]'}`}
                  >
                    {code.toUpperCase()}
                  </a>
                </li>
              ))}
            </ul>
            <ThemeSwitch toDark={h.nav.toDark} toLight={h.nav.toLight} />
            <Link href={`/${locale}/calendar`} className="ml-1 hidden min-h-[44px] items-center rounded bg-[var(--lp-ink)] px-4 font-bold text-[var(--lp-paper)] no-underline hover:opacity-90 sm:inline-flex">
              {h.nav.start}
            </Link>
          </nav>
        </header>

        <main id="main" tabIndex={-1} className="outline-none">
          <section aria-labelledby="hero-title" className="mx-auto flex max-w-[1180px] flex-wrap items-start gap-x-16 gap-y-10 px-5 pb-20 pt-6 sm:px-7 sm:pb-24 sm:pt-10">
            <div className="min-w-0 flex-[1_1_420px] sm:pt-6">
              <p className="m-0 mb-4 inline-block -rotate-[1.5deg] rounded-[3px] border-[1.5px] border-[var(--lp-ink)] bg-[var(--lp-chip)] px-2.5 py-1 text-[15px] font-bold uppercase">
                {h.eyebrow}
              </p>
              <h1 id="hero-title" className="lp-serif m-0 text-[44px] leading-[1.06] tracking-[-0.01em] sm:text-[58px] lg:text-[66px]">
                {h.heroTitle} <span className="lp-hi">{h.heroTitleHi}</span>
              </h1>
              <p className="m-0 mt-6 max-w-[470px] text-lg leading-relaxed sm:text-xl">{h.heroText}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="lp-postit-btn" />
                <Link href={`/${locale}/demo`} className="lp-link-hi text-[17px]">
                  {h.ctaExample} <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className="m-0 mt-5 text-sm text-[var(--lp-ink2)]">{h.noSignup}</p>
            </div>
            <div className="min-w-0 flex-[1_1_540px]">
              <HeroPreview
                locale={locale}
                labels={{ ...h.preview, summary: v => fill(h.preview.summary, v) }}
              />
            </div>
          </section>

      <section id="how" aria-labelledby="how-title" className="lp-ruled scroll-mt-4 border-y-2 border-[var(--lp-ink)]">
        <div className="mx-auto flex max-w-[1180px] flex-wrap gap-x-[72px] gap-y-8 px-5 pb-[72px] pt-16 sm:px-7">
          <h2 id="how-title" className="lp-serif m-0 flex-[1_1_260px] text-[36px] leading-[1.1] sm:text-[44px]">
            {h.how.title}<br /><span className="text-[var(--lp-red)]">{h.how.titleRed}</span>
          </h2>
          <ol className="m-0 flex flex-[2_1_520px] list-none flex-col gap-8 border-l-2 border-[var(--lp-margin)] p-0 pl-5 sm:pl-7">
            {h.how.steps.map((s, i) => (
              <li key={s.title} className="flex items-baseline gap-4 sm:gap-5">
                <span aria-hidden="true" className="lp-serif w-9 flex-none text-[40px] text-[var(--lp-red)]">{i + 1}</span>
                <div>
                  <h3 className="lp-serif m-0 mb-1.5 text-2xl">{s.title}</h3>
                  <p className="m-0 text-lg leading-relaxed">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="why-title" className="bg-[var(--lp-paper)]">
        <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-20 sm:px-7 sm:pt-[88px]">
        <h2 id="why-title" className="lp-serif m-0 max-w-[680px] text-[34px] leading-[1.12] sm:text-[44px]">
          {h.why.before}{' '}
          <span className="underline decoration-[var(--lp-red)] decoration-wavy decoration-2 underline-offset-8">{h.why.word}</span>{' '}
          {h.why.after}
        </h2>
        <ul className="m-0 mt-14 grid list-none items-start gap-x-10 gap-y-11 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
          <li className="lp-note min-h-[280px] -rotate-2" style={{ background: 'linear-gradient(180deg, #FFF3A6 0%, #FFEB85 100%)', borderRadius: '2px 2px 4px 22px / 2px 2px 4px 14px' }}>
            <span className="lp-pin" style={{ background: NOTE_PINS[0] }} />
            <div aria-hidden="true" className="mt-2 flex h-9 gap-0.5 overflow-hidden rounded-md">
              <div style={{ flex: 6, background: '#2B5FD9' }} />
              <div style={{ flex: 1.5, background: 'repeating-linear-gradient(135deg, #FDECE6 0 5px, #F6CFC2 5px 10px)', boxShadow: 'inset 0 0 0 1px #E59A84' }} />
              <div style={{ flex: 2.5, background: '#7C4DDB' }} />
            </div>
            <h3 className="lp-serif m-0 mb-2 mt-5 text-[25px]">{h.notes.gapsTitle}</h3>
            <p className="m-0 text-[17px] leading-relaxed">{h.notes.gapsText}</p>
          </li>
          <li className="lp-note mt-0 min-h-[280px] rotate-[1.5deg] sm:mt-6" style={{ background: 'linear-gradient(180deg, #FFDDE3 0%, #FFCDD6 100%)', borderRadius: '2px 2px 22px 4px / 2px 2px 14px 4px', ['--lp-note-shadow' as string]: 'rgba(90,20,40,0.4)' }}>
            <span className="lp-pin" style={{ background: NOTE_PINS[1] }} />
            <p className="m-0 mt-2 flex h-9 items-baseline gap-2.5">
              <span className="lp-serif text-[34px]">{formatMoney(1486, {}, locale)}</span>
              <span className="text-[15px]">{fill(h.notes.perDay, { amount: formatMoney(33, {}, locale) })}</span>
            </p>
            <h3 className="lp-serif m-0 mb-2 mt-5 text-[25px]">{h.notes.costTitle}</h3>
            <p className="m-0 text-[17px] leading-relaxed">{h.notes.costText}</p>
          </li>
          <li className="lp-note mt-0 min-h-[280px] -rotate-1 sm:mt-2" style={{ background: 'linear-gradient(180deg, #D9F0FF 0%, #C7E6FB 100%)', borderRadius: '2px 2px 4px 20px / 2px 2px 4px 12px', ['--lp-note-shadow' as string]: 'rgba(10,50,80,0.4)' }}>
            <span className="lp-pin" style={{ background: NOTE_PINS[2] }} />
            <div aria-hidden="true" className="mt-2 flex h-9 flex-wrap items-center gap-2 text-[15px] font-bold">
              <span className="rounded-full bg-[#23263A] px-3 py-1.5 text-white">{h.notes.maya}</span>
              <span className="rounded-full bg-white/70 px-3 py-1.5">{h.notes.leo}</span>
              <span className="rounded-full border-[1.5px] border-dashed border-[rgba(35,38,58,0.5)] px-3 py-1.5 text-[#3A3E52]">{h.notes.add}</span>
            </div>
            <h3 className="lp-serif m-0 mb-2 mt-5 text-[25px]">{h.notes.kidsTitle}</h3>
            <p className="m-0 text-[17px] leading-relaxed">{h.notes.kidsText}</p>
          </li>
        </ul>
        </div>
      </section>

      <section id="privacy" aria-labelledby="privacy-title" className="lp-dots scroll-mt-4">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-16 gap-y-9 px-5 py-[72px] sm:px-7">
          <div className="flex-[1_1_400px]">
            <h2 id="privacy-title" className="lp-serif m-0 text-[36px] text-[#FFE45C] sm:text-[40px]">{h.privacy.title}</h2>
            <p className="m-0 mt-3.5 max-w-[500px] text-lg leading-[1.65]">{h.privacy.text}</p>
          </div>
          <ul className="m-0 grid flex-[1_1_340px] list-none grid-cols-1 gap-x-5 gap-y-4 p-0 text-lg sm:grid-cols-2">
            {h.privacy.badges.map(b => (
              <li key={b} className="flex items-center gap-2.5"><Tick />{b}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="final-title" className="lp-graph">
        <div className="lp-pinking" aria-hidden="true" />
        <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-[72px] sm:px-7">
          <h2 id="final-title" className="lp-serif m-0 max-w-[640px] text-[40px] leading-[1.05] sm:text-[52px]">{h.final.title}</h2>
          <p className="m-0 mt-4 max-w-[520px] text-[19px]">{h.final.text}</p>
          <div className="mt-8">
            <HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="lp-postit-btn" />
          </div>
        </div>
      </section>
        </main>
      </div>
    </div>
  )
}
