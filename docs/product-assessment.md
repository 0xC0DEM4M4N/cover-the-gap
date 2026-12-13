# Covered — product, market and readiness assessment

**Prepared:** 12 December 2026
**Companion to:** `docs/monetisation-report.md`
**Basis:** codebase review, landing/legal copy, API and auth handlers, plan engine. The repo's default deployment URL returned HTTP 522 at the time of writing; verify production before acting on distribution plans.

---

## 1. How it could be monetised

Three routes are credible; two are not.

| Route | Model | Price | Effort | When |
|---|---|---|---|---|
| **Covered Plus** | Consumer subscription for *new* convenience: calendar sync, email reminders, exports, multi-household roles, cost splitting | £29/yr or £3.99/mo; Family £49/yr | Medium | 1–3 months |
| **Partner revenue** | Clearly labelled camp/activity directory; affiliate commission or fixed seasonal placement | 5–10% CPA, or £200–£1,000 per provider per season | Medium–high | 3–6 months |
| **Covered for Work** | Employer family benefit, direct to SMEs or via benefits platforms | £1–£3 per employee per year; £500–£2,000 SME package | High | 6–12 months |
| Donations | Existing Buy Me a Coffee / supporter tier | Voluntary | Low | Now |
| Ads / data sale | Display ads, data licensing | — | — | **Don't** |

**Rules that protect the brand**
- Keep the core free: local plans, all children, gap detection, cost tracking, share links, compare, print.
- Charge for new value, not for removing things people already have.
- Publish a one-line promise: free planner, paid convenience, labelled partner links, never sell data or show third-party ads.
- Price against the spend it controls: “less than a day of camp to plan the whole summer.”

**Illustrative annual revenue** (assumptions, not forecasts):

| | Conservative | Base | Stretch |
|---|---:|---:|---:|
| Peak monthly planners | 3,000 | 15,000 | 50,000 |
| Plus (1.5–3.5% at £29) | £1.3k | £10.9k | £50.8k |
| Partner revenue | £0.9k | £22.5k | £175k |
| B2B (2–30 employers) | £2.4k | £9.6k | £36k |
| Sponsorship + donations | £0.3k | £6.5k | £24k |
| **Total** | **~£5k** | **~£49k** | **~£286k** |

The binding constraint is distribution, not pricing. At £29 ARPU and ~2% conversion, paid acquisition will not pay back. Growth must come from the share loop, search content (term dates, cost calculators) and partners.

---

## 2. How to improve it to compete

### Acquisition
1. **Own the search demand around holidays, not the app.** Publish school term dates and inset days by council, holiday-cost calculators by city, and “how much does camp cost” pages. This is high-intent, repeatable, and the cost engine already exists.
2. **Make the share link a growth loop.** Every plan is shared with a co-parent or grandparent. Measure opens and new-planner creation, and make “start your own plan” the obvious next step on a shared view.
3. **Reduce setup to two minutes.** Prefill term dates from the council, offer a “summer 2027” template, and let people add a camp in one tap.

### Activation
4. **Show value before asking for anything.** The demo and no-signup flow are good; add a “your gaps cost £X to cover” summary at the end of setup, because that is the emotional hook.
5. **Import rather than type.** Accept an `.ics` school calendar or paste dates; let people photograph a camp timetable later. Typing twenty dates is the biggest drop-off risk.

### Retention
6. **Close the loop with reminders and calendar sync.** A planner used once in July is a tool; one that reminds you in May that camp booking opens is a subscription.
7. **Prompt for the next holiday.** “Summer done — half-term is in 7 weeks” is a natural re-engagement and makes seasonality less brutal.
8. **Make co-parenting a first-class feature.** Separate households, roles, comments and a shared cost statement. This is a distinct, higher-willingness-to-pay segment that generic calendars serve badly.

### Differentiation
9. **Turn the gap engine into the brand.** “Your calendar shows events; this shows what isn’t covered” is the best line on the site. Put it in the product, the share emails and the app store copy.
10. **Add benchmarks.** “Families in Bristol paid £38/day for camp this summer” turns anonymous cost data into useful, privacy-safe guidance and press stories.
11. **Cover the money, not just the time.** Tax-Free Childcare, free hours, sibling discounts, cancellation policies. This is where parents feel the value.
12. **Add a provider directory, but curate it.** Ten good local providers beats a national scrape. Label paid placement.

### Platform
13. **Make it a real PWA.** A manifest exists but there is no service worker; add offline caching and installability, then consider a Capacitor wrapper for the app stores.
14. **Integrate with where plans already live.** Google/Apple/Outlook calendar export, WhatsApp-friendly share cards, print handover packs.
15. **Keep the accessibility and privacy lead.** Both are already better than most competitors; say so plainly and keep them as product constraints, not marketing claims.

---

## 3. Issues, ranked by priority

### P0 — fix before promoting or charging

| # | Issue | Why it matters | Fix |
|---|---|---|---|
| 1 | **Production/brand health** — repo default URL returned 522; name/domain inconsistent (`Covered` vs `cover-the-gap`, “breeze” in env examples) | You cannot sell, take payments or sign partners on an unstable or confusing identity | Confirm the live deployment, buy/point a proper domain, standardise the name everywhere, add uptime monitoring |
| 2 | **`/store` is an unauthenticated upload with no rate limit** | Anyone can POST encrypted blobs; storage abuse and cost risk; acknowledged as unfinished in `CHANGES.md` | Cloudflare rate-limiting rule (e.g. 20/min/IP), Turnstile for suspicious traffic, monitor KV growth |
| 3 | **Account linking on unverified email** (`getOrCreateUser` links by email from the token) | If Auth0 email verification is off, a new sign-up can attach to an existing account — account takeover | Require `email_verified` in the token, or complete verification before linking; never auto-merge unverified emails |
| 4 | **No account deletion** | Privacy policy promises closure on request; UK GDPR right to erasure; Apple requires in-app deletion if accounts can be created | Add `DELETE /api/me`, delete boards and user row, confirm in UI, log the request |
| 5 | **No security headers** | Clickjacking, MIME sniffing, referrer leakage; basic due diligence for payments/partners | Add CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors` at the asset/Worker layer |
| 6 | **Legal pages are drafts** | Charging money and running affiliate links needs reviewed terms, privacy, refunds and disclosure | Solicitor review before launch; add subscription, cancellation and affiliate disclosure clauses |

### P1 — before charging or scaling

| # | Issue | Why it matters | Fix |
|---|---|---|---|
| 7 | **No analytics or email capture** | You cannot measure activation, conversion, retention or prove traction to a partner | Cookie-free Cloudflare Web Analytics + first-party events in D1; optional consented email capture; update privacy copy |
| 8 | **No backups or restore runbook for D1** | A bad migration or deletion loses paying users’ plans | Scheduled D1 exports, tested restore, documented RPO/RTO |
| 9 | **No error monitoring or alerting** | Failures are invisible until a user complains | Privacy-friendly error reporting, Worker alerts, uptime checks |
| 10 | **No API/integration tests** (only plan-logic tests) | Auth, boards and share regressions are expensive and easy to miss | Add tests for JWT validation, board CRUD, share upload/load limits |
| 11 | **Board state is stored without schema validation** | Malformed or hostile JSON can break clients; migration assumptions drift | Validate size (already) and shape server-side; reject unknown versions |
| 12 | **Edit key travels in the query string** | Query strings leak into logs, referrers and screenshots more readily than fragments | Keep secrets in the URL fragment, or exchange for a short-lived server token |
| 13 | **Home page hotlinks a large Wikimedia image** | Third-party dependency, performance and privacy cost on the most important page | Self-host responsive WebP/AVIF; keep the credit |
| 14 | **Bank holidays depend on Nager.Date at runtime** | External outage silently removes bank holidays | Cache responses in KV/D1 with a fallback list |
| 15 | **PWA manifest without a service worker** | “Installable/offline” expectations are not met | Add a service worker with offline shell and update strategy |
| 16 | **Data export completeness** | “Download everything” must include cloud boards, not just local state | Add an account export endpoint; verify deletion and export together |

### P2 — competitive and scale work

| # | Issue | Why it matters | Fix |
|---|---|---|---|
| 17 | Thin SEO surface (few indexable pages) | Acquisition depends on search and sharing | Term-date pages by council, cost calculators, holiday guides |
| 18 | No reminders/calendar sync | Weak retention and weak reason to pay | ICS export, email reminders, renewal prompts |
| 19 | Share permissions are binary (view/edit link) | Co-parenting needs roles, not a shared secret | Server-side share records with roles, revocation and audit |
| 20 | No location or provider inventory | Blocks partner revenue | Postcode district, curated provider schema, admin import |
| 21 | No B2B tenancy | Blocks the highest-value route | Organisations, seats, SSO, admin, aggregate reporting |
| 22 | English/French only | Limits market size | Add Spanish/German only with evidence; complete localisation first |
| 23 | Dependency and secret hygiene | Long-term security | Automated dependency updates, secret rotation, least-privilege D1 tokens |

**Already good:** accessibility (focus, labels, 44px targets, reduced motion), privacy posture, encrypted shares, local-first behaviour, i18n structure, pure/tested coverage maths, clear visual design.

---

## 4. Is there a place in the market?

**Yes — but as a focused tool, not a mass-market calendar.**

The market is split between:
- **Status quo:** Google Calendar, spreadsheets, WhatsApp, paper. Free but bad at “what is not covered”.
- **School communication apps:** Arbor, ParentPay, Classlist. Good at notices, not at planning care.
- **Booking/discovery:** camp operators selling direct; discovery sites and marketplaces. Good at booking, not at the whole holiday across children and family help.
- **Childcare marketplaces:** Bubble, Koru Kids, Childcare.co.uk. Good at finding a sitter or nanny, not at planning six weeks of mixed cover.
- **Employer benefits:** Bright Horizons, My Family Care and similar. Sell navigation and emergency care, usually to large employers.

Nobody clearly owns **“the whole holiday, every child, hour by hour, what it costs, and who is covering what”**. That is the gap Covered fills. The encrypted share link and the compare view make it collaborative, which is where the retention and the moat are.

**Who it is for**
- Primary consumers: working parents of 5–11-year-olds, especially two-working-parent households.
- High-value segment: separated/co-parenting families — two households, one plan, cost splitting.
- Secondary users: grandparents and childminders (view-only), who pull the planner into the family.
- Buyers with budgets: employers (benefit), camps (qualified bookings), platforms (licensing).

**Why now**
- Holiday childcare is a large, recurring cost and a scheduling nightmare; the mental load is a recognised workplace and wellbeing issue.
- Hybrid work has made “who covers Thursday?” more complex, not less.
- The camp market is fragmented, so planning across providers is genuinely hard.
- Trust in data handling is low; a no-tracking, local-first planner is differentiated.

**Honest risks**
- **Seasonality:** usage concentrates in July–August and half-terms. Annual pricing and B2B contracts are essential.
- **Willingness to pay:** parents expect free planners. The price must be framed against the childcare spend, and the free tier must stay useful.
- **Copyability:** a camp group or benefits platform could build a version. The defence is trust, the share graph, term-date coverage and cost benchmarks — not features.
- **Distribution:** the hardest problem. SEO and the share loop are the realistic channels; paid ads will not work at this price point.
- **Category risk:** it may be a feature of a larger family/benefits platform rather than a standalone company. That is a fine outcome — building for partnership or acquisition is a legitimate strategy.

**Verdict:** a real, defensible niche with a clear wedge and a plausible path to a small, durable business or an acquisition by a childcare/benefits platform. It is not a venture-scale consumer app on its own.

---

## 5. How to turn it into a legitimate app

“Legitimate” has four layers. The product layer is already strong; the others need work.

### Layer 1 — Legal and commercial
- Incorporate a limited company; separate business bank account.
- Register with the ICO and pay the data protection fee (unless exempt); publish a records-of-processing map.
- Complete a DPIA covering children’s names/ages, share links and any new email/analytics processing.
- Sign DPAs with Cloudflare, Auth0 and any email/payment provider; keep the subprocessor list current.
- Get the privacy notice and terms reviewed by a solicitor; add subscription, refund, cancellation and affiliate-disclosure terms.
- Professional indemnity and cyber insurance before taking payments or signing B2B contracts.
- Register for VAT when approaching the threshold; price inclusive and keep records.
- Publish an accessibility statement and a clear complaints/contact route.

### Layer 2 — Security and reliability
- Rate limits and bot protection on `/store` and `/api`; WAF in front of the Worker.
- Security headers, least-privilege database access, secret rotation, dependency scanning and updates.
- Email verification before account linking; account deletion and full data export.
- Backups, tested restore, documented RPO/RTO, incident-response plan and a status page.
- A basic penetration test (or at minimum an external review) before launch; fix and re-test.
- Log without personal data; keep retention short; monitor for abuse.

### Layer 3 — Product and operations
- Support inbox with a stated response time; changelog and roadmap.
- Error reporting and uptime monitoring that respect the privacy promise.
- Clear pricing, easy cancellation, no dark patterns, renewal reminders.
- Data export and deletion that actually work for cloud boards.
- A documented release process: tests, typecheck, build, migration check, rollback.

### Layer 4 — Distribution and store presence
- A proper domain and consistent brand before any paid activity.
- Ship as an installable PWA first; add push notifications when reminders exist.
- If going to the App Store/Play Store, wrap with Capacitor and meet the rules: in-app account deletion, privacy labels, age rating, review guidelines, no misleading subscription screens.
- Stripe (or similar) for payments; Apple/Google in-app purchase if selling digital features inside a native app.
- Press kit, screenshots, a short demo video, and a clear “what it does / what it does not do” page.
- Transparent monetisation page: what is free, what is paid, who pays you, and what you never do with data.

### A sensible sequence
1. **Weeks 1–4:** fix P0 issues, instrument, capture emails, verify deployment, settle brand/domain.
2. **Months 2–3:** legal review, DPIA, backups, security headers, API tests; launch Plus to a small group.
3. **Months 3–6:** partner pilot in one region; PWA/offline; reminders and calendar sync.
4. **Months 6–12:** B2B pilot; app-store wrapper if mobile demand is proven; formal support and SLAs.

---

## 6. Bottom line

- **Monetise:** free core + £29/year Plus + labelled partner revenue + employer benefit. Don't do ads or data.
- **Compete:** own holiday search (term dates, costs), cut setup to two minutes, make reminders and co-parenting the retention loop, and keep the trust position.
- **Fix first:** deployment/brand, `/store` abuse, email-verified account linking, account deletion, security headers, legal review.
- **Market:** a real niche with a clear wedge; likely a small durable business or an acquisition, not a venture-scale consumer app.
- **Legitimacy:** company, ICO/DPIA, DPAs, insurance, reviewed terms, rate limits, backups, monitoring, deletion/export, then PWA and stores. The product is ahead of the operations; close that gap before charging.
