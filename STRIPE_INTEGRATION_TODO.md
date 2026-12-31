# Stripe Integration TODO

The app already had Stripe Checkout (hosted). This pass only updated the parameters of the two existing
`stripe.checkout.sessions.create(...)` calls to match the Checkout Studio configuration. No new files,
routes or endpoints were added besides this document.

## Values to Replace

No placeholder values remain. Every `sample_only` parameter in both calls already uses real values from the app:

**Files containing Checkout Sessions:**
- [frontend/src/lib/server/subscription.ts](frontend/src/lib/server/subscription.ts)
- [frontend/src/lib/server/unlock.ts](frontend/src/lib/server/unlock.ts)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| mode (subscription.ts) | `subscription` | Nothing: recurring Pearcrow Pro / Monitor plan. |
| mode (unlock.ts) | `payment` | Nothing: one-time full-report unlock. |
| success_url (subscription.ts) | `input.successUrl` or `${SITE_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}` | Nothing. |
| success_url (unlock.ts) | `${SITE_URL}/check/<id>?unlock={CHECKOUT_SESSION_ID}` | Nothing. |
| cancel_url | caller-supplied / report page URL | Nothing. |
| line_items[].price (subscription.ts) | `STRIPE_FOUNDING_CUSTOMERS_PRICE_ID`, falling back to the hard-coded default in `frontend/src/lib/founding.ts` | Make sure the env var holds the live recurring Price ID in production. |
| line_items[].price_data (unlock.ts) | inline `price_data` from `reportUnlockPrice()` | Nothing: no Dashboard price needed. |

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [frontend/src/lib/server/subscription.ts](frontend/src/lib/server/subscription.ts)
- [frontend/src/lib/server/unlock.ts](frontend/src/lib/server/unlock.ts)

| Parameter | Value |
|-----------|-------|
| ui_mode | `hosted_page` (stripe-node 23.1.0, so the `hosted_page` value applies; use `hosted` only if the SDK drops below 21.0.0) |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: false }` |
| automatic_tax | `{ enabled: false }` |
| allow_promotion_codes | `false` |
| payment_method_collection | `always` (subscription.ts only: it applies to `mode: "subscription"`) |
| submit_type | `auto` |
| origin_context | `web` |

### Removed

| Parameter | Previous value | Files |
|-----------|----------------|-------|
| locale | `pt ? "pt-BR" : "auto"` | both |

Checkout now uses its default locale detection (the buyer's browser language) instead of forcing `pt-BR`
on the Portuguese site.

### Kept (not controlled by these Studio settings)

`customer_email`, `metadata`, `subscription_data`, `payment_intent_data`, `custom_text` and
`adaptive_pricing` were left as they were.

## Setup

Environment variables (see [frontend/.env.example](frontend/.env.example)); server-only, never `NEXT_PUBLIC_`:

| Variable | Purpose |
|----------|---------|
| `STRIPE_SECRET_KEY` | Secret API key (`sk_test_...` / `sk_live_...`) from https://dashboard.stripe.com/apikeys |
| `STRIPE_FOUNDING_WEBHOOK_SECRET` | Signing secret of the webhook endpoint `/api/stripe/webhook` |
| `STRIPE_FOUNDING_CUSTOMERS_PRICE_ID` | Recurring Price ID of the subscription |
| `STRIPE_API_BASE` | Local tests only (stripe-mock); leave empty in production |

Dependency: `stripe@^23.1.0` in `frontend/package.json` (already installed). The client is created without an
explicit API version, so it uses the SDK's pinned version.

## Project structure (relevant files, all pre-existing)

- `frontend/src/lib/server/stripe.ts`: Stripe client.
- `frontend/src/lib/server/subscription.ts`: subscription Checkout Session + billing portal.
- `frontend/src/lib/server/unlock.ts`: one-time report-unlock Checkout Session and its fulfillment.
- `frontend/src/app/api/stripe/webhook/route.ts`: webhook handler.
- `frontend/src/app/payment/success/page.tsx`: post-payment page.

## How it works

1. The server creates a Checkout Session (`ui_mode: hosted_page`) and redirects the buyer to `session.url`.
2. The buyer pays on the Stripe-hosted page and returns to `success_url` (or `cancel_url`).
3. `checkout.session.completed` (and the subscription/invoice events) reach `/api/stripe/webhook`, which unlocks
   the report or records the subscription. The report unlock is also confirmed on return via the session id.

## Testing

- Use test-mode keys (`sk_test_...`).
- Cards: `4242 4242 4242 4242` (success), `4000 0025 0000 3155` (3D Secure), `4000 0000 0000 9995` (declined).
  Any future expiry, any CVC, any postal code.
- Forward webhooks locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- Since `billing_address_collection` is `auto`, Checkout only asks for the address when needed; tax is not
  calculated (`automatic_tax` disabled) and promo codes are not accepted.

## Next steps

- If you later want Stripe Tax, promotion codes or phone collection, change them in Checkout Studio and re-sync
  both calls.
- Confirm the Portuguese site still reads well now that `locale` is no longer forced to `pt-BR`.
- Keep fulfillment in the webhook as the source of truth (already the case).

## Resources

- https://support.stripe.com
- https://docs.stripe.com/mcp
