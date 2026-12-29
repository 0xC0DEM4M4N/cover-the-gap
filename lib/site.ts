/**
 * Site-wide settings. The product name is a placeholder until the rebrand is
 * settled: change `name` here and the home page, footer and metadata follow.
 */
export const siteConfig = {
  name: 'Covered',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://covered.hannahredmond.co.uk').replace(/\/$/, ''),
  buyMeACoffeeUrl: process.env.NEXT_PUBLIC_BUY_ME_A_COFFEE_URL || 'https://buymeacoffee.com/hmr0001j',
  buyMeACoffeeId: 'hmr0001j',
}

/**
 * True on production builds. Workers Builds sets WORKERS_CI_BRANCH (Pages: CF_PAGES_BRANCH) at build
 * time; any branch other than the production one is a preview and is kept out
 * of search results.
 */
export function isIndexable(): boolean {
  const branch = process.env.WORKERS_CI_BRANCH || process.env.CF_PAGES_BRANCH
  const prod = process.env.PRODUCTION_BRANCH || 'main'
  return !branch || branch === prod
}
