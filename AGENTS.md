# Agent Notes: Breeze

## Project type

Next.js 14 static export served by a Cloudflare Worker with static assets. No Next.js API routes — backend handlers live in `functions/` and are routed by `worker/index.js`.

## Key conventions

- **Static export**: `next.config.js` uses `output: 'export'`. Always build with `STATIC_EXPORT=1 next build` before deploying.
- **API handlers**: add new endpoints under `functions/api/` as `onRequest(context)` and register the route in `worker/index.js` (paths must also match `run_worker_first` in `wrangler.toml`). Shared server helpers go in `functions/_shared/`.
- **Auth**: Auth0. The client logs in via the Auth0 Universal Login page, then sends the ID token as a `Bearer` token in the `Authorization` header. The handlers validate the JWT with `verifyAuth0Token(request, env)` and resolve the user with `getOrCreateUser(env, sub, email)` from `functions/_shared/auth.js`.
- **Database**: Cloudflare D1 bound as `COVER_THE_GAP_DB`. Use parameterised queries only.
- **Secrets**: store production secrets with `wrangler secret put`:
  - `AUTH0_DOMAIN` — Auth0 tenant domain (also set in `wrangler.toml` `[vars]`)
  - `AUTH0_AUDIENCE` — Auth0 API identifier (also set in `wrangler.toml` `[vars]`)
  - `ALLOWED_ORIGINS` — optional, comma-separated extra origins allowed to call the API from a browser (same-site calls never need it). CORS goes through `functions/_shared/origin.js`; never reflect arbitrary origins.
- **Client env vars** (must be available at build time, prefix with `NEXT_PUBLIC_`):
  - `NEXT_PUBLIC_AUTH0_DOMAIN`
  - `NEXT_PUBLIC_AUTH0_CLIENT_ID`
  - `NEXT_PUBLIC_AUTH0_AUDIENCE`
  - `NEXT_PUBLIC_SITE_URL` — canonical site URL used in page metadata
- **Local dev**: copy `.dev.vars.example` → `.dev.vars` and `.env.example` → `.env.local`.
- **Checks**: `npm test` (Vitest) and `npm run typecheck` before committing.
- **Privacy**: the landing page promises no cookies and no analytics. Don't add tracking without updating that copy.
- **i18n**: all user-facing strings go in `messages/en.json` and `messages/fr.json`. Use `next-intl`'s `useTranslations` in components.

## Client-side state

- All screens use plan format v2 via `components/planner/PlanProvider.tsx` (`usePlan()` → `plan`, `update(fn)`, `replace`, `readOnly`, `mode`). Edits go through the pure functions in `lib/plan/edit.ts`.
- New UI uses the `--pl-*` tokens (Tailwind `pl-*` colours, `.pl-card`, `.pl-glass`, `.pl-hatch`) so light and dark work without `dark:` classes. Keep touch targets ≥ 44px, real buttons/labels, and an accessible name on anything that is only colour.
- Plan format v2 lives in `lib/plan/` (people, day window, timed bookings, pricing). Use `toPlanV2()` on anything loaded from storage or a share link; it migrates v1. Put coverage/cost maths in `lib/plan/coverage.ts` with tests, not in components.
- Don't write the plan into the URL; it stays in localStorage / D1 and only leaves via encrypted share links.

- Anonymous state lives in `localStorage` via `lib/state.ts`.
- Account state lives in Cloudflare D1 and is accessed via `lib/cloud-boards.ts`.
- Auth state is provided by `components/AuthProvider.tsx`.

## When changing this file

Update this file if you add new environment variables, change the auth/session model, or modify the deployment/build process.
