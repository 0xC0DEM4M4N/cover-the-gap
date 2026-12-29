import type { Metadata } from 'next'
import Link from 'next/link'
import localFont from 'next/font/local'
import BrandMark from '@/components/BrandMark'
import HomeCta from '@/components/home/HomeCta'
import HomeLanguageLink from '@/components/home/HomeLanguageLink'
import HomeScene from '@/components/home/HomeScene'
import ThemeSwitch from '@/components/home/ThemeSwitch'
import player from '@/components/home/art/player'
import SiteFooter from '@/components/SiteFooter'
import { seasonFor } from '@/lib/home/season'
import { pageMetadata } from '@/lib/seo'
import { siteConfig } from '@/lib/site'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'
import '@/styles/home/home.css'

// Fredoka for the page; Shantell Sans, a marker hand, only for Aunty Jo.
const fredoka = localFont({
  src: [
    { path: '../fonts/fredoka-400.woff2', weight: '400' },
    { path: '../fonts/fredoka-600.woff2', weight: '600' },
    { path: '../fonts/fredoka-700.woff2', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-fredoka',
})
const shantell = localFont({ src: '../fonts/shantell-sans-800.woff2', weight: '800', display: 'swap', variable: '--font-shantell' })

type Home = typeof enMessages.home
const homeByLocale: Record<string, Home> = { en: enMessages.home, fr: frMessages.home as Home }
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const h = homeByLocale[locale]
  return pageMetadata({ locale, path: '', title: h.metaTitle, description: h.metaDescription })
}

const icon = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: '#1E2230', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const GETS = [
  <svg key="gap" {...icon}><rect x="3" y="5" width="18" height="16" rx="3" fill="#FFFDF6" /><path d="M8 3v4M16 3v4M3 10h18" /><path d="M11 13h6v5h-6z" fill="#FF8A70" /></svg>,
  <svg key="cost" {...icon}><circle cx="12" cy="12" r="9.5" fill="#FFE45C" /><path d="M15 9.2c-.6-1.7-4.8-1.9-4.8 1 0 2.3.8 4-1 6h6M8.6 12.8h4.4" /></svg>,
  <svg key="share" {...icon}><path d="M8.5 10.7l7-3.8M8.5 13.3l7 3.8" /><circle cx="6" cy="12" r="3" fill="#FFFDF6" /><circle cx="18" cy="5.8" r="3" fill="#8EC5FF" /><circle cx="18" cy="18.2" r="3" fill="#CDB6FF" /></svg>,
]

function Tick() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#1E2230" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Two wordings, one shown: the season decides (see lib/home/season.ts). */
function Seasonal({ words }: { words: { summer: string; winter: string } }) {
  if (words.summer === words.winter) return <>{words.summer}</>
  return <><span className="on-summer">{words.summer}</span><span className="on-winter">{words.winter}</span></>
}

export default function HomePage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const other = locale === 'fr' ? 'en' : 'fr'
  const h = homeByLocale[locale]
  const s = h.scene
  const name = siteConfig.name
  const playerHtml = player.replace(/\{\{(\w+)\}\}/g, (_, k: string) => escapeHtml((h.player as Record<string, string>)[k] ?? k))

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

  const stage = (
    <>
      <div className="navw">
        <nav aria-label={h.nav.label} className="nav">
          <Link href={`/${locale}`} aria-label={fill(h.nav.home, { name })} className="mark"><BrandMark size={40} /><span>{name}</span></Link>
          <a href="#how" className="nl">{h.nav.how}</a>
          <a href="#privacy" className="nl">{h.nav.privacy}</a>
          <Link href={`/${locale}/boards`} className="nl">{h.nav.plans}</Link>
          <HomeLanguageLink to={other} />
          <ThemeSwitch toDark={h.nav.toDark} toLight={h.nav.toLight} />
          <Link href={`/${locale}/calendar`} className="btn btn-s">{h.nav.start}</Link>
        </nav>
      </div>

      <div className="intro" id="start" tabIndex={-1}>
        <h1>{h.heroTitle}</h1>
        <p className="prob"><Seasonal words={s.problem} /></p>
        <p>{h.heroText}</p>
        <div className="cta">
          <HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="btn btn-p" />
          <Link href={`/${locale}/demo`} className="btn">{h.ctaExample}</Link>
        </div>
        <ul className="gets">{s.gets.map((g, i) => <li key={g}>{GETS[i]}{g}</li>)}</ul>
      </div>

      <p className="sr-only">{s.story}</p>
      <div aria-hidden="true">
        <div className="clock" data-clock>08:00</div>
        {(['a', 'b', 'c', 'd', 'e'] as const).map((k, i) => {
          const c = s.captions[i] as { when: string; title: string | { summer: string; winter: string }; text?: string | { summer: string; winter: string } }
          const both = (v: string | { summer: string; winter: string }) => (typeof v === 'string' ? v : <Seasonal words={v} />)
          return (
            <div key={k} className={`cap cap-${k}`}>
              <span className="when">{c.when}</span>
              <p className="t">{both(c.title)}</p>
              {c.text && <p className="x">{both(c.text)}</p>}
            </div>
          )
        })}
        <div className="day">
          <div className="track">
            <div className="blk" data-from="0" data-to=".1" style={{ left: 0, width: '10%', background: '#FFA98F' }} /><div className="lbl" data-from="0" data-to=".1" style={{ left: 0 }}>{s.bar.travel}</div>
            <div className="blk" data-from=".1" data-to=".7" style={{ left: '10%', width: '60%', background: '#8EC5FF' }} /><div className="lbl" data-from=".1" data-to=".24" style={{ left: '10%' }}>{s.bar.camp}</div>
            <div className="blk" data-jo="1" style={{ left: '70%', width: '15%', background: '#FFE45C' }} /><div className="lbl hand" data-jo="1" style={{ left: '70%' }}>{s.jo}</div>
            <div className="blk" data-gr="1" style={{ left: '85%', width: '15%', background: '#CDB6FF' }} /><div className="lbl" data-gr="1" style={{ left: '85%' }}>{s.bar.gran}</div>
            <div className="nogap">{s.bar.nobody}</div>
            <div className="none">{s.bar.empty}</div>
            <div className="head" />
          </div>
          <div className="need" data-need>{fill(s.toCover, { time: '10 h' })}</div>
        </div>
      </div>

      <div className="end">
        <h2>{s.end.title}</h2>
        <p>{s.end.text}</p>
        <div className="cta"><HomeCta locale={locale} startLabel={h.ctaStart} openLabel={h.ctaOpen} className="btn btn-p" /></div>
      </div>
    </>
  )

  return (
    <>
      <a href="#start" className="pl-skip">{h.skip}</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <HomeScene
        built={seasonFor(new Date())}
        className={`${fredoka.variable} ${shantell.variable}`}
        words={{ toCover: s.toCover, allCovered: s.allCovered, play: h.player.play, pause: h.player.pause, seekText: h.player.seekText, money: h.player.money }}
        artWords={{ nobody: s.nobodySign, jo: s.jo }}
        pauseLabel={s.pause}
        playLabel={s.play}
        stage={stage}
        footer={<SiteFooter variant="home" />}
      >
        <div dangerouslySetInnerHTML={{ __html: playerHtml }} />

        <section className="real" aria-labelledby="why-title">
          <h2 id="why-title">{h.why.title}</h2>
          <div>
            <div data-rv="" className="leaf" style={{ ['--fold' as string]: '50deg', ['--from' as string]: '0%', ['--r' as string]: '-.8deg' }}>
              <picture>
                {/* Phones get the planner as it looks on a phone; the full week is unreadable that small. */}
                <source media="(max-width: 40rem)" srcSet={`/home/${locale}/phone.webp`} width={390} height={844} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="shot" src={`/home/${locale}/planner.webp`} alt={h.shots.week} width={1440} height={722} loading="lazy" decoding="async" />
              </picture>
            </div>
          </div>
        </section>

        <section id="privacy" className="dark" aria-labelledby="privacy-title">
          <div>
            <div>
              <h2 id="privacy-title">{h.privacy.title}</h2>
              <p style={{ marginTop: 22 }}>{h.privacy.text}</p>
              <p><Link href={`/${locale}/privacy`}>{h.privacy.link}</Link></p>
            </div>
            <ul className="ticks">{h.privacy.badges.map(b => <li key={b}><Tick />{b}</li>)}</ul>
          </div>
        </section>
      </HomeScene>
    </>
  )
}
