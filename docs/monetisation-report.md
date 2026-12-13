# Covered — monetisation assessment

**Prepared:** 12 December 2026
**Product:** Covered (repo `cover-the-gap`) — a free, local-first school-holiday childcare planner for parents.
**Basis:** codebase review (Next.js 14 static export, Cloudflare Worker/D1/KV, Auth0), landing page and legal copy, plan/coverage engine, share and account flows. The default deployment URL in the repo (`cover-the-gap.pages.dev`) returned HTTP 522 at the time of writing, so no live traffic data was available. Figures marked "assumption" are planning estimates, not measured.

---

## 1. Executive summary

Covered has a genuine wedge: it plans **hour-by-hour childcare cover per child**, shows the **gaps**, and prices the whole holiday. That is narrower and more useful than a family calendar, and the encrypted share link gives it a natural distribution loop.

It is also, deliberately, a **free product with no ads, no tracking and no data selling** — promises made on the landing page and in the privacy notice. Any monetisation plan has to work *with* that promise, not quietly break it. That rules out the easy options (ads, data, third-party trackers) and points to three credible routes:

| Route | What it sells | Realistic ceiling | Verdict |
|---|---|---|---|
| **Covered Plus** (consumer subscription) | Convenience: reminders, calendar sync, exports, multi-household | Low–medium | Do it, but as a small, honest add-on — not a paywall on today's features |
| **Camp/activity partner revenue** | Qualified intent at the moment a gap is found | Medium | Best near-term revenue; needs location + provider deals |
| **Employer / B2B benefit** | A family-friendly benefit employers give staff | High | Highest ceiling and recurring revenue, but a different company |
| **Donations** (existing) | Goodwill | Very low | Keep, don't plan around it |
| **Ads / data / marketplace** | — | — | Don't: conflicts with the brand, or needs an operations team |

**Recommendation:** keep the core free and trustworthy, then layer:
1. a low-price annual **Plus** tier for *new* power features (not for removing features people already have);
2. **partner revenue** from a curated, clearly labelled holiday-camp directory once location exists;
3. a **B2B pilot** (“Covered for Work”) sold through benefits platforms, which is where the recurring money is.

The single biggest blocker is not pricing — it is **measurement**. There is no analytics, no email capture and no way to know how many people create a plan, fill a gap or share it. Fix that first, or every number below stays a guess.

---

## 2. What is already built (and what that enables)

**Product strengths**
- Per-child, per-minute coverage model (`lib/plan/types.ts`, `coverage.ts`) — gaps, clashes, costs per child and per activity. This is the defensible bit.
- Flexible pricing: per day, per session, per hour, or free, charged per child. A genuine “what will this cost?” calculator already exists under the hood.
- Read-only and editable encrypted share links (AES-GCM, ciphertext in KV, key in the URL) — a strong trust story and a viral loop.
- Compare two plans side by side — a wedge for separated and co-parenting families.
- Optional account sync (D1), local-first by default, EN/FR, light/dark, print, accessibility work already done.
- Low marginal cost: Cloudflare static assets + D1 + KV, Auth0 free tier. Infra is likely tens of pounds a month, not thousands.

**Gaps that limit monetisation**
- No location/postcode, no provider or camp inventory, no booking links.
- No email or notification system — so no reminders, no re-engagement, no list to sell to partners.
- No payments, invoices or subscription state.
- No product analytics — you cannot currently prove traction to a partner or measure conversion.
- The privacy notice and terms promise “no ads, no analytics or tracking” and “free”; the home page promises “No ads, no tracking”. Affiliate links, sponsorship or subscriptions all require careful copy and legal updates.
- Seasonal usage (summer dominates, then half-terms/Easter/Christmas) — monthly-only pricing will churn badly.
- Brand/domain loose ends: product is “Covered”, repo/domain is `cover-the-gap`, environment examples still reference “breeze”. A payment page and partner deals need a consistent, trusted domain.
- `NEXT_PUBLIC_BUY_ME_A_COFFEE_URL` exists in `.env.example` but the app hard-codes the URL in `lib/site.ts` — minor, but symptomatic of the donation link being an afterthought.

---

## 3. The constraint that matters most

The current positioning is an asset: **“private by default, free, no ads, no tracking.”** Parents are handing over children’s first names, ages and daily whereabouts. Trust is the moat.

So the monetisation rule should be explicit and public:

> The planner stays free. We charge for extra convenience, and we take a clearly labelled commission from some booking links. We never sell data or show third-party ads.

That single sentence protects the brand while allowing Plus and partner revenue. It does mean:
- Any affiliate link must be **clearly labelled** (ASA/CMA rules treat commission links as advertising).
- Any new email capture needs consent, a purpose and an unsubscribe.
- Any analytics must be **cookie-free and first-party** (Cloudflare Web Analytics plus your own D1 events), with the privacy notice updated.
- A sponsor slot is still “advertising” in the ordinary sense; either call it what it is or don’t do it.

Do not quietly change the promise. The audience that chooses a no-tracking planner is exactly the audience that will notice.

---

## 4. The options, assessed

### A. Covered Plus — consumer subscription
**What:** £3.99/month or £29/year for power features.

**What to charge for (new value, not existing value):**
- Calendar sync (ICS export and subscribe) so the plan lands in Google/Apple/Outlook.
- Email reminders: camp booking opens, payment due, holiday starts, “you still have 3 uncovered days”.
- PDF/CSV export and a printable handover pack for childminders/grandparents.
- Multi-household: two parents in separate homes, grandparent view-only access, roles and permissions.
- Cost sharing: split totals, a simple statement between co-parents.
- Unlimited children/plans if a limit is ever needed (keep it generous).
- Priority support and early access.

**Do not** paywall account sync, share links or gap detection. Those are the product’s reason to exist and its distribution.

**Why it can work:** the app is managing £2,000–£5,000+ of holiday childcare for a family with two children. £29/year is roughly one day of camp — an easy mental comparison (“less than a day of camp to plan the whole summer”).

**Why it is not enough alone:** 1–3% conversion is realistic for a utility with seasonal use. At 15,000 peak monthly planners that is 225–450 subscribers, or £6.5k–£13k a year. Useful, not a living.

**Effort:** medium (calendar export is small; reminders need email infrastructure; roles need schema and sharing changes).
**Time to first revenue:** 4–8 weeks after instrumentation.

---

### B. Holiday-camp and activity partner revenue
**What:** when a parent has a gap, show genuinely relevant, bookable options nearby — and earn a commission or a fixed placement fee.

This is the most natural fit: the product already identifies the exact day, time, child age and location need. That is high-intent inventory.

**Two models:**
1. **Affiliate/CPA:** 5–10% of a £150–£300 weekly booking, or a fixed £10–£40 per booking. Requires providers with affiliate programmes or direct deals; many UK camps do not run public affiliate schemes, so this is partnership work, not a switch you flip.
2. **Sponsored/featured listings:** £200–£1,000 per provider per season for a clearly labelled featured slot in their area/category. Easier to sell to independent camps; must be labelled and must not distort recommendations.

**Prerequisites:** postcode/location, a provider directory (name, ages, dates, hours, price, booking URL), and coverage in at least one region before launch. Start with 10–20 providers in one city or county, not nationwide.

**Revenue illustration:** 15,000 peak planners × 1.5% converting a booking × £100 average commission ≈ £22.5k per season. At 50,000 planners and 2.5% conversion it is ~£175k. These are assumptions, not forecasts; the binding constraint is deal supply, not demand.

**Effort:** medium–high (data + partnerships + disclosure).
**Time to first revenue:** one season (3–6 months).

---

### C. Employer benefit / “Covered for Work”
**What:** sell the planner (and a holiday-cost calculator) to employers as a family-friendly benefit, either direct to SMEs or bundled through a benefits platform.

**Why it is attractive:** recurring contract revenue, a real budget line (family/wellbeing benefits), and the product genuinely reduces parental stress and absence. Employers already buy childcare navigation, emergency care and family support.

**Pricing:** roughly £1–£3 per employee per year for a lightweight benefit; £500–£2,000/year for an SME package; enterprise deals through a benefits platform or reseller. Fifty 1,000-employee employers at £2 PEPY is £100k/year.

**What it needs:** white-label/branding, SSO (Auth0 can do this), an admin view, aggregate-only reporting (no individual tracking), a DPA, security questionnaire answers, accessibility statement, and a sales motion. That is a different company from a free consumer app — but it is the highest-ceiling path and the one most likely to produce stable revenue.

**Pragmatic route:** partner with an existing benefits platform rather than build a sales team. Validate with 5–10 conversations before writing code.

**Effort:** high.
**Time to first revenue:** 6–12 months.

---

### D. Licensing / white-label / API
**What:** license the coverage-and-cost engine to a childcare marketplace, school app, nursery group, charity or local authority.

**Why:** high leverage per customer, no consumer marketing. **Why not first:** needs a clean API, multi-tenancy and support; buyers are slow; the current codebase is a single-tenant static app.

A specific angle: English councils have a statutory duty to report on childcare sufficiency. A tool that helps parents plan *and* gives councils aggregate, anonymised demand signals could be sold as a sufficiency-planning product. Procurement-heavy, but a real budget exists. Treat as a later option.

---

### E. Donations / supporter tier
Already present (“Buy me a coffee”). Realistically a few hundred pounds a year at this stage. Keep it, make it tasteful, and consider a “Supporter” badge or early-access tier for people who want to fund the project. Do not model a business on it.

---

### F. Content, SEO and a cost index
The app is a tool, but the search demand around it is content: “school holiday dates 2027”, “how much does summer camp cost”, “tax-free childcare”, “free childcare hours”, “holiday childcare [city]”. A public **Holiday Childcare Cost Index** (aggregate, anonymised, no personal data) could earn press coverage and backlinks, and the cost calculator is already built.

This is not a separate revenue line so much as the **acquisition engine** for A and B. It is also the cheapest defence against paid-acquisition economics that do not work at a £29 price point.

A high-value product idea in the same vein: **school term dates and inset days by council**. It is fragmented, high-intent, reduces setup friction (“Covered already knows your school’s holidays”), and creates a page for every locality.

---

### G. Marketplace for sitters/nannies — park it
Tempting, but it means supply acquisition, vetting, safeguarding, insurance, payments, disputes and regulation. Koru Kids, Bubble, Childcare.co.uk and others already own it. Partner (referral/CPA) rather than build. Revisit only with a team and a safeguarding plan.

### H. Ads and data — reject
Display ads would raise pennies per thousand views, require consent in the UK, and destroy the one thing that differentiates the product. Selling or “sharing” data is worse. A single clearly labelled seasonal sponsor is the acceptable middle ground, and only if the audience is large enough to matter.

---

## 5. Recommended model and pricing

**Free forever (keep it genuinely useful):**
- Unlimited local plans, all children, gap detection, cost tracking, share links, compare, print, dark mode.
- Account sync stays free for existing and new users (it is the trust hook and the bridge to recurring value).

**Covered Plus — £29/year or £3.99/month (annual promoted):**
- Calendar sync (ICS).
- Reminders by email (booking opens, payment due, uncovered days).
- PDF/CSV export and handover pack.
- Multi-household roles (second parent, grandparent, childminder).
- Cost splitting/statement.
- Priority support, early access.
- Optional: unlimited saved plans if a cap is ever introduced; school term-date packs.

**Family — £49/year:** up to three households, grandparent access, shared cost statement. This is the co-parenting/separated-family package and may convert better than Plus.

**Partner revenue:** clearly labelled camp/activity directory; affiliate where available, fixed placement where not.

**B2B:** “Covered for Work” at £1–£3 PEPY, sold via benefits platforms.

**Framing:** “Less than a day of camp to plan the whole summer.” Annual-only for consumers, because usage is seasonal.

---

## 6. Illustrative revenue model

Steady-state annual figures at three scale scenarios. All inputs are assumptions to validate, not forecasts.

| Line | Conservative | Base | Stretch |
|---|---:|---:|---:|
| Peak monthly planners | 3,000 | 15,000 | 50,000 |
| Plus conversion | 1.5% | 2.5% | 3.5% |
| Plus ARPU £29 | £1,305 | £10,875 | £50,750 |
| Affiliate: converting planners / avg commission | 0.5% × £60 = £900 | 1.5% × £100 = £22,500 | 2.5% × £140 = £175,000 |
| B2B employers × £1,200 | 2 = £2,400 | 8 = £9,600 | 30 = £36,000 |
| Sponsorship | £0 | £5,000 | £20,000 |
| Donations | £300 | £1,500 | £4,000 |
| **Total** | **~£5k** | **~£49k** | **~£286k** |

**Cost side:** infrastructure likely £20–£100/month; Stripe ~1.5% + 20p per UK card payment; one-off legal/DPIA and design costs; the founder’s time is the real cost. At the conservative end this is a hobby that pays for itself; at the base it is a modest side income; at the stretch it is a small business.

**The acquisition warning:** at £29 ARPU and ~2% conversion, revenue per visitor is well under £1. Paid acquisition at typical parenting-keyword CPCs will lose money. Growth has to come from the share loop, SEO/content and partnerships. Instrument the share loop (how many recipients open a plan, how many create their own) — it is the cheapest acquisition channel the product has.

---

## 7. Roadmap

### Next 30 days — measure and validate
1. Add **Cloudflare Web Analytics** (cookie-free) and first-party product events in D1: plan created, gap filled, share created, share opened, account created, return visit. Update privacy copy.
2. Add **optional email capture** (“email me when booking opens”, “send me my plan”) with consent. This is the asset for Plus and for partner deals.
3. Add a two-question **willingness-to-pay** prompt after a plan is finished (“would you pay £29/year for reminders and calendar sync?”).
4. Fix the brand/domain and the coffee-link env wiring; get the live deployment healthy.
5. Start **10 conversations**: 5 parents (what would you pay for?), 5 benefits platforms/employers (would you buy this?).
6. Draft and publish the monetisation promise (free core, labelled partners, no data sale).

### Months 1–3 — Plus and a partner pilot
1. Ship **ICS calendar export** (small, high perceived value) and **email reminders**.
2. Launch **Covered Plus** at £29/year with a founding-member price; grandfather everything existing.
3. Add **postcode + a curated directory** for one region; sign 10–20 providers; label every commercial link; measure click-through and conversion.
4. Publish 3–5 **SEO calculators/pages** (holiday cost by city, camp cost comparison, term dates by council).
5. Update privacy/terms for email, affiliate disclosure and analytics.

### Months 3–9 — B2B pilot
1. Package “Covered for Work”: branded planner, cost calculator, directory, a “plan the summer in one evening” webinar.
2. Sign 3–5 SME employers or one benefits-platform partnership.
3. Build the minimum enterprise requirements: SSO, admin, aggregate reporting, DPA, security answers.

### Months 9–18 — leverage
1. White-label/licensing deal with a benefits platform, school app or childcare group.
2. One clearly labelled seasonal sponsor, only if audience size justifies it.
3. Consider the council sufficiency angle if public-sector appetite is proven.

---

## 8. What to build, mapped to this codebase

| Need | Where it touches |
|---|---|
| Product analytics + events | New `functions/api/events.js` writing to D1; Cloudflare Web Analytics in the layout; privacy copy in `messages/*.json` and `lib/legal/content.ts` |
| Email capture + reminders | New D1 table and `functions/api/` endpoint; email provider (Resend/Postmark) via Worker; unsubscribe route; consent copy |
| Subscription state | New D1 tables (`subscriptions`), Stripe Checkout + webhook handler in `functions/api/billing/`; entitlement helper used by Plus features |
| Calendar sync | Pure ICS generator in `lib/plan/` + a route/handler; no server state needed |
| Location/directory | `location` on the plan (postcode district only), provider schema in D1, admin import, `functions/api/providers.js` |
| Multi-household roles | Extend plan/share model (`lib/plan/types.ts`, `share.ts`) with roles; server-side share records rather than the current opaque KV blob |
| B2B tenancy | Organisation/seat tables in D1, Auth0 organisations, admin UI, aggregate-only reporting |
| Exports | CSV/PDF generators in `lib/plan/`; print styles already exist |

Keep coverage/cost maths in `lib/plan/coverage.ts` with tests, as the repo already does. Do not put pricing logic in components.

---

## 9. Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| **Trust erosion** | The no-ads/no-tracking promise is the brand | Public monetisation promise; label every paid link; keep the free core free; no third-party trackers |
| **UK GDPR / children’s data** | First names, ages, daily whereabouts | DPIA before email/analytics; data minimisation; retention limits; DPAs with subprocessors; ICO Children’s Code; no data sale |
| **Seasonality** | Revenue and usage spike in summer | Annual plans, B2B contracts, Easter/Christmas/half-term campaigns, off-season content |
| **Low willingness to pay** | Parents expect free planners | Price against the £3k+ childcare spend; charge for new convenience; validate before building |
| **Paid acquisition economics** | £29 ARPU cannot support high CAC | Grow via share links, SEO, partnerships; instrument the loop |
| **Affiliate supply** | Many UK camps lack affiliate programmes | Direct deals, fixed placements, start in one region |
| **Marketplace safeguarding** | Vetting, insurance, regulation | Partner with regulated providers; do not build supply |
| **Subscription law** | UK DMCCA/CMA rules on renewals and cancellation | Clear pre-contract info, renewal reminders, one-click cancel, 14-day cooling-off handling |
| **VAT** | Digital services are VATable | Monitor the threshold; price inclusive; keep records |
| **Platform dependency** | Cloudflare/Auth0 pricing or limits change | Keep export/portability; avoid deep lock-in in the data model |
| **Brand/domain inconsistency** | Payments and partner deals need trust | Settle the name, buy the domain, fix env examples and metadata |

---

## 10. Metrics and kill criteria

**Track from day one**
- Activated planners (plan created with dates + at least one child + one booking).
- Gap-to-booking conversion (did the user fill the gaps?).
- Share rate and share-open rate (the viral loop).
- Free-to-Plus conversion, monthly and annual; churn; refunds.
- Affiliate click-through, booking conversion, revenue per 1,000 planners.
- Email capture rate and unsubscribe rate.
- B2B: conversations → pilots → contracts.

**Kill/keep criteria**
- If Plus conversion is below **0.5%** after 1,000 activated planners, drop the subscription or reprice.
- If affiliate click-through is below **5%** or revenue per 1,000 planners is below **£50**, rethink the directory.
- If there is no B2B pilot after **10 serious conversations**, park it and focus on partner revenue.
- If the share loop produces fewer than **0.2 new planners per shared plan**, fix the loop before spending on growth.

---

## 11. Bottom line

Covered should not try to become a generic family calendar or a childcare marketplace. Its advantage is the **gap**: it tells a parent exactly what is not covered and what that costs. Monetise the moment that insight creates:

1. **Keep the planner free** and protect the privacy promise.
2. **Charge a small annual fee for convenience** (calendar sync, reminders, exports, multi-household) — new value, not removed value.
3. **Earn partner revenue** when a gap turns into a booking, once location and a curated provider list exist.
4. **Sell the benefit to employers** through benefits platforms, where recurring budgets live.
5. **Measure everything first** — the site currently cannot prove its own value, which blocks pricing, partnerships and investment.

The realistic near-term outcome is a product that pays for itself and a few thousand pounds a year from Plus and partners. The realistic long-term outcome, if the B2B route works, is a small but durable business built on the same trust position — which is worth more than an ad-supported planner ever would be.
