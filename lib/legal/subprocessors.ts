/**
 * Every outside service that receives data from Covered, built from the code
 * (functions/, worker/, wrangler.toml, lib/plan/holidays.ts, the Auth0 SDK).
 * The privacy page renders this list.
 *
 * KEEP THIS LIST TRUE: whenever an integration, SDK, API, font, embed or
 * script is added or removed, update it in the same change.
 */
export type Locale = 'en' | 'fr'
type T = Record<Locale, string>

export interface Subprocessor {
  name: string
  url: string
  purpose: T
  data: T
  when: T
}

export const LEGAL_VERSION = '1.0'
export const LEGAL_EFFECTIVE = '2026-12-11'

export const subprocessors: Subprocessor[] = [
  {
    name: 'Cloudflare',
    url: 'https://www.cloudflare.com/privacypolicy/',
    purpose: { en: 'Hosts the site, stores encrypted shared links (Workers KV) and plans saved to an account (D1).', fr: 'Héberge le site, stocke les liens partagés chiffrés (Workers KV) et les plannings enregistrés dans un compte (D1).' },
    data: { en: 'Every visit: IP address and browser details. Shared links: the plan, encrypted in your browser so Cloudflare and we cannot read it. Accounts: your saved plans and your account email.', fr: 'Chaque visite : adresse IP et informations sur le navigateur. Liens partagés : le planning, chiffré dans votre navigateur, donc illisible pour Cloudflare comme pour nous. Comptes : vos plannings enregistrés et l’e-mail du compte.' },
    when: { en: 'Always', fr: 'Toujours' },
  },
  {
    name: 'Auth0 (Okta)',
    url: 'https://www.okta.com/privacy-policy/',
    purpose: { en: 'Signs you in if you choose to create an account.', fr: 'Vous connecte si vous choisissez de créer un compte.' },
    data: { en: 'Your email address, sign-in details and an account ID.', fr: 'Votre adresse e-mail, vos informations de connexion et un identifiant de compte.' },
    when: { en: 'Only if you sign in', fr: 'Seulement si vous vous connectez' },
  },
  {
    name: 'Nager.Date',
    url: 'https://date.nager.at/',
    purpose: { en: 'Looks up the bank holidays for the region you pick.', fr: 'Récupère les jours fériés de la région choisie.' },
    data: { en: 'The region and year, plus your IP address as with any web request. Nothing about your plan.', fr: 'La région et l’année, ainsi que votre adresse IP comme pour toute requête web. Rien sur votre planning.' },
    when: { en: 'When a plan needs bank holidays', fr: 'Quand un planning a besoin des jours fériés' },
  },
  {
    name: 'Wikimedia Commons',
    url: 'https://foundation.wikimedia.org/wiki/Policy:Privacy_policy',
    purpose: { en: 'Serves the photograph on the home page.', fr: 'Fournit la photographie de la page d’accueil.' },
    data: { en: 'Your IP address and browser details, as with any web request.', fr: 'Votre adresse IP et les informations sur votre navigateur, comme pour toute requête web.' },
    when: { en: 'When you open the home page', fr: 'Quand vous ouvrez la page d’accueil' },
  },
]
