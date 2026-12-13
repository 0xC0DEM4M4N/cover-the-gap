# Breeze

A parent's holiday planner. Build a visual cover plan for school holidays, track costs, spot uncovered days, and share with co-parents or grandparents.

## Features

- **Visual coverage calendar** — see the whole holiday at once, colour-coded by activity.
- **Live cost tracking** — set a cost per activity and watch totals update as you plan.
- **Gap detection** — red "uncovered days" counter shows where you still need cover.
- **Split-day booking** — morning camp + afternoon grandparents in one day, no duplicate events.
- **Share via URL** — send a read-only or editable link by email, WhatsApp, or SMS.
- **Compare boards** — put two plans side by side to see matching activities and shared gaps; works with saved boards or shared links.
- **Optional free account** — sign in with Auth0 to save boards to your account and access them on any device.
- **Local-first** — no account required; boards work in your browser using `localStorage`.
- **Dark mode & print** — easy on the eyes at night, plus a clean print layout.

## Tech stack

- **Frontend**: [Next.js 14](https://nextjs.org/) (App Router, static export), [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/)
- **Internationalisation**: [next-intl](https://next-intl-docs.vercel.app/) (English & French)
- **Hosting**: [Cloudflare Workers](https://developers.cloudflare.com/workers/) with [static assets](https://developers.cloudflare.com/workers/static-assets/): the static export in `out/` is served directly; `worker/index.js` handles `/store`, `/load` and `/api/*` using the handlers in `functions/`
- **Database**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (users, sessions, boards)
- **Share storage**: [Cloudflare KV](https://developers.cloudflare.com/kv/) (encrypted share blobs)
- **Auth**: [Auth0](https://auth0.com/) (free tier: 25,000 monthly active users)

## Local development

```bash
npm install
cp .env.example .env.local        # browser settings (Auth0, site URL)
cp .dev.vars.example .dev.vars    # server settings for the Worker
npm run dev        # Next.js dev server (pages only, no API)
npm run preview    # build, then run the full site with the Worker on http://localhost:8787
npm test           # unit tests (plan format, coverage and costs)
npm run typecheck
```

`npm run preview` uses local copies of KV and D1. For the database tables locally, run the migrations once with `npx wrangler d1 execute cover-the-gap-db --local --file=./migrations/001_initial.sql` (and `002_auth0.sql`).

## Deployment

The site is a Cloudflare **Worker** (`wrangler.toml` has `main` and `[assets]`). Workers Builds deploys it on every push to `main`: build command `npm run build`, deploy command `npx wrangler deploy`.

### One-time setup

1. D1 database and KV namespace: their IDs are in `wrangler.toml`. For a fresh account, create them with `npx wrangler d1 create cover-the-gap-db` and `npx wrangler kv namespace create CALENDAR_DATA`, put the IDs in `wrangler.toml`, then apply the schema:

   ```bash
   npx wrangler d1 execute cover-the-gap-db --remote --file=./migrations/001_initial.sql
   npx wrangler d1 execute cover-the-gap-db --remote --file=./migrations/002_auth0.sql
   ```

2. Auth0: create a **Single Page Application** and an **API**. Add `http://localhost:3000/auth/callback`, `http://localhost:8787/auth/callback` and `https://<your-site>/auth/callback` to the allowed callback URLs, and the same origins to logout URLs and web origins. Under the API's **Machine to Machine Applications** tab, toggle your SPA **ON**, or login fails with `invalid_request`. Turn on **email verification** for the database connection: the API will not link an existing account to an unverified email address.

3. Server secrets (each prompts for the value):

   ```bash
   npx wrangler secret put AUTH0_DOMAIN     # your-tenant.eu.auth0.com, no https://
   npx wrangler secret put AUTH0_AUDIENCE   # the API identifier, exactly as in Auth0
   ```

   Optional but recommended, so deleting an account also removes the Auth0 identity (a Machine to Machine app with the `delete:users` scope):

   ```bash
   npx wrangler secret put AUTH0_MGMT_CLIENT_ID
   npx wrangler secret put AUTH0_MGMT_CLIENT_SECRET
   ```

4. Build variables: in the dashboard, Workers & Pages → cover-the-gap → Settings → Build → Variables and secrets, add `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_AUTH0_DOMAIN`, `NEXT_PUBLIC_AUTH0_CLIENT_ID` and `NEXT_PUBLIC_AUTH0_AUDIENCE`. They are read by `next build`, not at runtime. `NEXT_PUBLIC_BUY_ME_A_COFFEE_URL` is optional.

5. Security: `public/_headers` sets CSP, HSTS and the other security headers for the static export; `worker/index.js` sets them for `/api/*`, `/store` and `/load`. The `RATE_LIMITER_STORE` and `RATE_LIMITER_API` bindings in `wrangler.toml` cap share uploads and API calls per IP. If you use Auth0's custom domain, add it to `connect-src` in `public/_headers`.

### Deploy by hand

```bash
npm run deploy     # next build && wrangler deploy
```

## Data & privacy

- Boards saved to an account are stored as JSON in Cloudflare D1 and belong to that account.
- Anonymous boards remain in the browser's `localStorage` only.
- Share links use client-side AES-GCM encryption; the encrypted blob is stored in Cloudflare KV and the decryption key never leaves the URL. Links expire after about 13 months without being opened (each open pushes the expiry back).
- The share endpoints only accept requests from the site itself (plus any origins listed in `ALLOWED_ORIGINS`), and reject oversized or malformed uploads.
- No analytics or tracking cookies are included. If you add stats, prefer a cookie-free option (e.g. Cloudflare Web Analytics) and update the privacy copy in `messages/*.json`.

## Project structure

```
app/[locale]/          # Next.js pages (landing, calendar, boards, compare, settings, demo)
components/            # React components
functions/             # API handlers (onRequest), routed by worker/index.js
worker/index.js        # Worker entry: routes /store, /load, /api/* to functions/
  api/boards/          # Board CRUD endpoints (Auth0-protected)
  store.js, load.js    # Encrypted share links (KV)
  _shared/             # Shared server helpers (auth, allowed origins)
lib/                   # Client utilities and types
  plan/                # Plan format v2: types, v1 → v2 migration, coverage/gap/cost engine (+ tests)
migrations/            # D1 schema migrations
messages/              # i18n translations (en, fr)
public/                # Static assets
```

## Plan format

Plans are moving from **v1** (`lib/types.ts`: one child, whole days or morning/afternoon) to **v2** (`lib/plan/`):

- **People** – one column per child, each can override the day's hours.
- **Day length** – the hours that need cover (default 08:00–18:00). Blocks are drawn in proportion to it and gaps are measured in minutes.
- **Bookings** – an activity for one or more people on a date, with real start and end times.
- **Prices** – per day, per session, per hour or free; charged per child.

`toPlanV2()` accepts anything stored or shared so far and converts v1 losslessly (a morning becomes the first half of the day, an afternoon the second; costs keep their v1 totals). `planSummary()` / `dayCoverage()` give the numbers the screens need: uncovered minutes, days with gaps, costs per child and per activity, and clashes.

All screens now use v2. Old data is converted automatically: plans saved in the browser are copied to new v2 storage keys the first time the app opens (the v1 copies are left in place as a backup), account boards and share links are converted when they're loaded.

### Where things live

```
lib/plan/            types, migrate (v1 → v2), coverage (gaps/costs), edit (pure edit operations),
                     storage (browser), share (encrypted links), legacy (v2 → v1 for compare), demo, format
components/planner/  PlanProvider (load/save/share/demo), Planner (page), WeekView, MonthView, ListView,
                     PhoneDayView, DayPanel (editing), ActivitiesPanel, dialogs, StartScreen, ui (buttons, dialog, icons)
app/globals.css      design tokens (--pl-*) for light and dark; Tailwind maps them as `pl-*` colours
```

Theme: `ThemeProvider` follows the device (light/dark) until the person picks one; it sets `data-theme` on `<html>` and the `--pl-*` tokens switch with it.
