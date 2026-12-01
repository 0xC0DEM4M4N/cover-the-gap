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
- **Hosting**: [Cloudflare Pages](https://pages.cloudflare.com/)
- **Serverless functions**: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- **Database**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (users, sessions, boards)
- **Share storage**: [Cloudflare KV](https://developers.cloudflare.com/kv/) (encrypted share blobs)
- **Auth**: [Auth0](https://auth0.com/) (free tier: 25,000 monthly active users)

## Local development

```bash
npm install
cp .env.example .env.local        # browser settings (Auth0, site URL)
cp .dev.vars.example .dev.vars    # server settings for Pages Functions
npm run dev        # Next.js dev server
npm test           # unit tests (plan format, coverage and costs)
npm run typecheck
```

The app uses a static export, so the Cloudflare Pages Functions are only available when running `wrangler pages dev`.

## Running Pages Functions locally

Copy `.dev.vars.example` to `.dev.vars` (server side) and `.env.example` to `.env.local` (exposed to the browser), fill them in, then run:

```bash
npx wrangler pages dev out --compatibility-date=2026-05-03
```

You will need to build the static export first (`npm run build`) so the `out/` directory exists.

## Deployment

### One-time setup

1. Create a Cloudflare D1 database:

   ```bash
   npx wrangler d1 create breeze-planner-db
   ```

2. Copy the `[[d1_databases]]` snippet from the output into `wrangler.toml`.

3. Apply the schema:

   ```bash
   npx wrangler d1 execute breeze-planner-db --remote --file=./migrations/001_initial.sql
   ```

4. Create an Auth0 account and tenant. In the Auth0 dashboard:
   - Create a new **Single Page Application**.
   - Add the allowed callback URLs: `http://localhost:3000/auth/callback`, `http://localhost:8788/auth/callback`, and your production URL (e.g. `https://7f62cd9b.breeze-planner.pages.dev/auth/callback`).
   - Create an **API** with the identifier `https://breeze-planner.pages.dev/api`.
   - Under the API's **Machine to Machine Applications** tab, find your SPA application and toggle it **ON**, then authorize it. Without this step login will fail with an `invalid_request` error on the callback.

5. Set the production secrets / vars:

   ```bash
   npx wrangler pages secret put AUTH0_DOMAIN   # e.g. your-auth0-domain.us.auth0.com
   npx wrangler pages secret put AUTH0_AUDIENCE # e.g. https://breeze-planner.pages.dev/api
   ```

   Also update `wrangler.toml` `[vars]` with the same values, and set the build-time env vars `NEXT_PUBLIC_AUTH0_DOMAIN`, `NEXT_PUBLIC_AUTH0_CLIENT_ID`, and `NEXT_PUBLIC_AUTH0_AUDIENCE` in your Cloudflare Pages build settings.

### Build and deploy

```bash
rm -rf out .next
STATIC_EXPORT=1 next build
npx wrangler pages deploy out --project-name=breeze-planner --branch=main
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
functions/             # Cloudflare Pages Functions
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
