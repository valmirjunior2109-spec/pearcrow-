# Pearcrow

**Know which clients actually make your agency money.**

Pearcrow is a web app for owners of digital agencies. It puts fees, hours and costs together and shows the profit and margin of every client and project, with alerts when a margin gets too low.

Website: [pearcrow.com](https://pearcrow.com) · Positioning and voice: [`docs/marca/posicionamento.md`](docs/marca/posicionamento.md)

## What it does

| Page | What it answers |
|---|---|
| Dashboard | Revenue, costs, profit and margin of the period, clients ranked by profit, what needs attention, the last 12 months |
| Alerts | Margins under the limit, hours over what the fee covers, fixed fees that can't reach the margin anymore, renewals |
| Clients / Projects | Profit per client and per project, CSV export |
| Retainers | Recurring revenue, hours used against hours sold, fee history, renewals |
| Time / Costs / Team | The inputs: hours, one-off and monthly costs, what an hour of each person costs |

Not there yet, on purpose: several logins per agency, and imports from time tracking or accounting tools.

## Plan and billing

One plan, US$49 per month, with a 14-day trial that needs a card. The price and the trial are in [`frontend/src/lib/billing.ts`](frontend/src/lib/billing.ts); the Stripe price is created on the first checkout.

Stripe is the source of truth. The server copies the state of the plan to `agency_subscriptions` on every webhook and when the person comes back from Stripe. The database refuses to create or change agency data without a plan (`has_plan()`); reading and deleting stay open, so someone who cancels can export their data. Deleting the account cancels the plan first.

## How the money is counted

Margin = (revenue − labor − direct costs) ÷ revenue. Periods never reach past today.

- **Retainer:** the monthly fee divided by the days of that month, for each day the contract runs. A fee change starts on its own date (`retainer_terms`), so past months don't move.
- **Fixed fee:** spread evenly from the start date to the end date.
- **Hourly:** billable hours × the bill rate saved on each entry.
- **Extra revenue:** on its date; negative for a discount or refund.
- **Labor:** hours × the person's cost saved on each entry. A raise changes only later hours, unless you choose to correct the past.
- **Costs:** one-off or monthly, on a project, a client or the agency. Overhead lowers the agency's net profit, never a client's margin.

The sums live in SQL (`agency_financials`, `agency_months`); margins, health and alerts live in [`frontend/src/lib/agency/calc.ts`](frontend/src/lib/agency/calc.ts), shared by the app and the weekly email.

## Architecture

```text
Browser ──► Next.js on Vercel (frontend/)
   │          /                      landing page
   │          /sign-up /login ...    Supabase Auth
   │          /app/...               the product
   │          /admin                 owner only (ADMIN_EMAIL): usage counts and product feedback
   │          DELETE /api/account    deletes the user and, by cascade, the agency
   │          GET  /api/cron/margin-digest       weekly email, Mondays (CRON_SECRET)
   │          POST /api/digest/unsubscribe       signed link of that email
   │          POST /api/billing/*    checkout, billing page and plan check on Stripe
   │          POST /api/stripe/webhook           plan changes
   │          POST /api/product-feedback         the Feedback button (anonymous)
   └──────► Supabase: the app reads and writes with the user's own session; row-level security checks the owner of every row
```

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, Supabase (Postgres and Auth), Stripe, Resend, PostHog (optional).

## Run it

```bash
cd frontend
npm install
cp .env.example .env.local   # fill in Supabase at least
npm run dev
```

Apply `supabase/migrations/` in order. The agency tables are in `20261231000000_agency_margin.sql`.

```bash
npm run typecheck && npm run lint && npm test && npm run build
# database rules (accrual, isolation between agencies), in a transaction that rolls back; use a local or test database:
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ../supabase/tests/agency_margin.sql
```

## Deploy

1. Apply the new migrations **before** deploying the frontend.
2. Supabase → Authentication: sign-ups on, a real SMTP sender, and `https://pearcrow.com/app` and `https://pearcrow.com/update-password` in the redirect URLs.
3. Vercel (root `frontend/`): the variables in [`frontend/.env.example`](frontend/.env.example). `GET /api/health` says which ones arrived.

## Legacy

Pearcrow (earlier Publishub) had other products: video analysis, an accessibility scanner, and checks and monitoring of AI-built apps. Their pages were removed (they redirect to the home page) and the code is in the git history. Still here and not used by the current product: `backend/` (the old video API), `marketing/`, `social-assets/`, `docs/ai-search/` and `docs/produto/`. Their tables stay in the database; no migration deletes them.
