# Changes from the original code

## 29 December 2026: "Walk through the day", leave, asking for help, calendar

**Home page**
- A paper-cut scene that moves with the page's own scroll (`lib/home/motion.ts`), a 24-second silent "how it works" player, the real planner and privacy. English and French, light and dark.
- Winter clothes and snow from November to February, summer the rest of the year (`lib/home/season.ts`). Add `?season=summer` or `?season=winter` to see the other one.
- With reduced motion the scene is one still picture. Everyone else gets a pause button, and the player only starts when pressed.
- The language link remembers the choice, like every other language control.
- The artwork in `components/home/art/` is generated: replace the files rather than editing them by hand.
- Replaces the torn-paper page, its Wikimedia photograph and four unused screenshots.

- The player shows what the cover costs: prices on the paid blocks and a running total for both children (`home.player` in the messages; amounts are in the player's `data-b` values).
- The sun and moon keep clear of the opening words.

**Annual leave** (`lib/plan/leave.ts`, Settings > Time off work)
- Each adult has a number of days. Bookings of an activity marked as using their leave are counted: up to half the plan's day is half a day; weekends and bank holidays are free.

**Asking for help** (`lib/plan/requests.ts`, `functions/api/requests.js`, `/help`)
- Send one or more gaps to a helper by link. They answer yes or no with no account, and a yes goes into the plan with one tap.
- Question and answer are encrypted in the browser. The key is only in the link's hash. Stored in the existing `CALENDAR_DATA` KV namespace, so there is no migration to run. New questions share the 20-a-minute upload limit (`RATE_LIMITER_STORE`).
- A plan's request keys are removed before it is shared.

**Calendar and reminders** (`lib/plan/ics.ts`)
- Download the plan as a calendar file, with optional alerts and the uncovered gaps. Activities can have a "book by" date, with a reminder file of its own.
- The file is a copy, not a live feed: a feed would need the server to be able to read the plan.

**Also**
- Every page has its sharing image again, and the default site address is https://covered.hannahredmond.co.uk.
- Wikimedia is out of the content security policy, since nothing loads from it now.
- Privacy policy 1.1 covers the new features. It is still a draft for legal review.

**Builds and previews**
- The four fonts ship with the site (`app/fonts`, Open Font Licence) instead of being downloaded from Google during the build. Google now returns some addresses Next.js 14 can't read, which broke the build.
- Branch previews have their own `[previews]` settings in `wrangler.toml`, with a separate KV namespace. Sign-in is off on previews.

**Checked**: 47 unit tests (requests run through the real worker), typecheck, lint, build, an end-to-end run of all three features against a local worker, and axe on 14 pages in light and dark at 1440, 375 and 320 px.

## 13 December 2026: language follows the browser

- `/` now sends visitors straight to the best language: an explicit choice saved in `localStorage` (`locale`), then the first supported browser language, then English. The old root page also had a bug that made the browser-language branch unreachable, so it always chose English.
- Removed the language splash screen from `/`. The redirect is an inline script that runs before paint; only visitors with JavaScript off see the language links, as a `<noscript>` fallback.
- Every language control (`LocaleSwitcher`, the home page EN | FR links, the footer's other-language link) now remembers the choice, so `Français`/`English` sticks on the next visit to `/`. No cookie, so the privacy promise is unchanged.
- Added `pickLocale`, `isLocale` and `rememberLocale` to `lib/i18n.ts` with tests.

## 12 December 2026: P0 hardening

**Abuse and transport**
- Added Cloudflare Rate Limiting bindings (`RATE_LIMITER_STORE`, `RATE_LIMITER_API`) and a small fallback limiter (`functions/_shared/rate-limit.js`). `/store` is capped at 20 requests a minute per IP; `/api/*` and `/load` at 120. 429 responses carry `Retry-After`.
- Added `public/_headers` (CSP, HSTS, frame denial, referrer and permissions policy) for the static export, and `functions/_shared/headers.js` for Worker responses.

**Accounts**
- `getOrCreateUser` now requires a verified email before linking an existing account. The token check also validates `email_verified`, `nbf` and array-valued `aud`. Unverified users get a 403 instead of a silent account link.
- Added `DELETE /api/me` and a Settings → Account → Delete account action. It deletes the user’s boards and user row, then best-effort deletes the Auth0 identity via an optional M2M app (`AUTH0_MGMT_CLIENT_ID` / `AUTH0_MGMT_CLIENT_SECRET`). Local browser plans are left alone and the UI says so.
- Added English and French copy for account deletion.

**Config and docs**
- Fixed two pre-existing ESLint quote errors (`app/layout.tsx`, `app/[locale]/IntlProvider.tsx`) that made `next build` fail at the lint step.
- Updated the privacy notice to say an account can be closed in Settings.
- Wired `NEXT_PUBLIC_BUY_ME_A_COFFEE_URL` through `siteConfig` and cleaned the stale “breeze” audience placeholders in the example env files.
- Documented the new secrets, rate-limit bindings, security headers and Auth0 email verification in `README.md` and `AGENTS.md`.

**Before deploying**
- Confirm `public/_headers` is applied by Workers static assets (check response headers on a deployed page).
- Configure the two rate-limit bindings in `wrangler.toml` and, if you want full identity deletion, the Auth0 M2M app with `delete:users`.

## Clean-up and fixes

**Removed**
- Build output (`out/`, `.next/`), Wrangler cache, macOS files, `tsconfig.tsbuildinfo`.
- The old static HTML version of the app (`index.html`, `calendar.html`, `settings.html` in the root).
- `holibrolly-redirect/` (redirect site for the earlier name; keep it in its own repo if it's still deployed).
- `functions/shorten.js`: an open URL-shortener proxy the app never called.
- Google Analytics. The landing page promises "No cookies" and "No analytics", and GA sets cookies (which in the UK needs a consent banner). If you want stats, Cloudflare Web Analytics is cookie-free; update the privacy copy if you add it.
- `.env.local` / `.dev.vars` were not copied. Use the new `.env.example` and `.dev.vars.example`.

**Share links (`functions/store.js`, `functions/load.js`)**
- Links now last about 13 months, and each open pushes the expiry back, so a plan shared in spring still works in summer. Existing links get the longer life the next time they're opened.
- Only the site itself (plus `ALLOWED_ORIGINS`) can upload. Uploads must be valid encrypted data under ~200 KB.
- Link ids are validated, and new ids are 12 characters (old 8-character links still load).

**API (`functions/api/*`)**
- CORS no longer echoes back any website's origin. Same-site calls work as before; add local dev origins with `ALLOWED_ORIGINS`.

**Privacy**
- The plan is no longer written into the address bar on every save. It stays in the browser (or your account), and the address bar is cleared once a shared plan has been saved locally. Old bookmarked links with a plan in them still open.
- Copy updated to match ("your plan is saved in this browser and only leaves it when you share it"), in English and French.

**Defaults and settings**
- The starter plan no longer contains family names ("Franck Holiday", "Hannah Holiday"). It has neutral activities, and its dates are the coming summer instead of fixed 2026 dates.
- New **Currency** setting (Settings → Country). Prices no longer switch to € just because the language is French. Older plans keep their previous behaviour until a currency is picked.
- Canonical URL comes from `NEXT_PUBLIC_SITE_URL` (it pointed at breeze.com).
- Removed a duplicate `categories` block in both translation files (the second one silently overrode the first).

## New plan format (v2), in `lib/plan/`

- `types.ts`: people (with an optional day of their own), a configurable day, timed bookings that can cover several children, and activities priced per day, session or hour, or free.
- `migrate.ts`: `toPlanV2()` converts any v1 plan or share link without losing anything. Morning and afternoon split at the middle of the day (13:00 by default), and costs keep their v1 totals.
- `coverage.ts`: gaps in minutes, back-to-back segments for drawing blocks, clashes, days to cover, costs per child and per activity, with filters by child and date range.
- `plan.test.ts`: 14 tests, including the exact example week from the mockups (5 h 30 m uncovered, £336).

One behaviour change: a day that is half school now counts as a day to plan (v1 counted it as half a day).

## Checked
- `npm run typecheck`, `npm test` (14 passing), `next lint` (only the existing hook-dependency warnings), and a full static build. The build was run with a stand-in for Google Fonts because this environment can't reach it; on your machine it will download Inter as normal.

## Round 2: the screens on the new format

**Planner (`/calendar`)**
- Week view with blocks sized to the hours, one column per child, gaps hatched and labelled. Each child's column is a button that reads out the whole day for screen readers.
- Month view (tiles with a bar per child and a gap or cost badge) and list view (week tables), plus a day view for phones with a strip of the week's days.
- Day panel: every booking and gap with times. Fill a gap, add an activity with real start and end times for one or more children, copy it to other days that week, edit or remove bookings. Painting over existing bookings replaces just that time.
- Stats: uncovered hours, total cost per child, this week or month, days to cover and bank holidays. The child chips filter everything.
- Activities panel: search (when there are more than 6), "used in this view" with hours, everything else folded away.
- Start screen: name, dates, hours to cover, children. Open a saved plan or a shared link, or try the example.
- Save (named, plus your account when signed in), share (view-only or an editable copy; no unencrypted fallback any more), print.
- Opening a shared link is read-only, with a "Keep my own copy" button. Editable links become your own copy on the first change.

**Other pages**
- Settings rebuilt with six sections: people (each child can have their own hours), plan and day length, activities and prices (per day, session or hour, or free, with colours), language and region (currency, bank holidays), display (light, dark or match my device), and account and data (sign in, saved plans, download everything, delete the plan).
- Saved plans page shows uncovered hours and cost for each plan.
- Compare works one child at a time through an adapter, so it carries on working unchanged.
- The demo is the two-child example from the designs, and nothing in it is saved.

**Light/dark and accessibility**
- Design tokens for light and dark, following the device until someone chooses. Glass stat cards over a soft colour wash. Cards have no borders.
- Block text colour is picked by measured contrast. Gaps never rely on colour. There's a visible focus outline, a skip link, 44px targets, labelled form fields, focus-trapped dialogs that close on Escape, and reduced motion is respected.

**Removed**: the old planner components (`CalendarGrid`, `EventModal`, `Legend`, the old modals, `CalendarProvider`, `DemoProvider`, `useCalendar`, guided tour) and the `react-joyride` dependency. The guided tour targeted the old layout.

**Checked**: 28 unit tests, typecheck, lint, a full build, and a headless-browser run through the demo (select, fill a gap, month, list, dark, phone), creating a plan with two children, reload persistence, settings, French, an old saved plan and an old share link.

## Not done yet
- A guided tour for the new layout, if you want one back.
- Sharing with people (invites with view/edit rights in D1).
- Rate limiting on `/store`: add a Cloudflare rate-limiting rule for `POST /store` in the dashboard (e.g. 20 per minute per IP).

## 11 December 2026: legal pages, standards fixes and the new home page

**Legal and privacy**
- New `/privacy` and `/terms` pages in English and French, linked from every footer (including 404, the sign-in screen and the language picker). The text is a **draft for legal review**. Operator: Hannah Redmond, contact@hannahredmond.co.uk; governing law England and Wales.
- The outside services list lives in one place, `lib/legal/subprocessors.ts` (Cloudflare, Auth0, Nager.Date, Wikimedia Commons). Update it in the same change whenever a service is added.
- Removed the floating Buy Me a Coffee widget and the Flaticon stylesheet, so no third-party script or stylesheet loads on any page (the only outside requests are the home photo and, on plans, bank-holiday dates). The coffee link stays in the footer.
- Birth-year check (18+) before the first sign-in, in `components/AgeGate.tsx`. It is per device and client-side; an under-age answer blocks sign-in on that device for 24 hours.

**Search and sharing**
- Every page has its own title, description and canonical, with English/French alternates (`lib/seo.ts`). App pages are `noindex`; home, the example, privacy and terms are indexed.
- New sharing image (`app/opengraph-image.png`). "Breeze" is gone from all copy.

**Accessibility**
- Activity colours now always reach 4.5:1 for their text (tested), the week view's time labels are full strength, and the compare page uses the planner's colours.
- Skip links on saved plans and compare. The example plan's banner is now a labelled region.

**Home page (Idea C from the design board)**
- Torn paper on a linen desk: the menu is printed on the hero sheet, the real week sits under it with two post-its, then three steps, the month view, privacy and a photo band. Light and dark, English and French, with phone captures on phones.
- Font is Nunito. Real screenshots are in `public/home/en|fr/`. The closing photograph is hotlinked from Wikimedia Commons and credited in the footer; swap in your own photo when you have one.
