# Stripe Checkout setup

Maison Rips uses Stripe-hosted Checkout for wallet top-ups. The browser never credits a wallet directly: the wallet is credited only by the signed webhook after Stripe confirms a paid Checkout Session.

## Environment variables

Set these in the production hosting dashboard (never commit real values):

- `STRIPE_SECRET_KEY`: Stripe secret API key. Start with an `sk_test_` key for testing; use `sk_live_` only after completing the launch checklist.
- `STRIPE_WEBHOOK_SECRET`: signing secret for the webhook endpoint below.
- `NEXT_PUBLIC_APP_URL`: canonical HTTPS origin of the deployed site, without a trailing slash.
- `AUTH_SECRET`: a cryptographically random secret used to sign login sessions.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: initial administrator credentials used only by the destructive full seed. Use a unique password of at least 12 characters.

## Stripe webhook

Create a webhook endpoint in Stripe pointing to:

`https://YOUR-DOMAIN/api/stripe/webhook`

Subscribe to:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

Copy that endpoint's signing secret into `STRIPE_WEBHOOK_SECRET`. Test-mode and live-mode webhook secrets are different. Do not use the local Stripe CLI secret in production.

## Launch sequence

1. Configure the variables above in the hosting provider.
2. Apply the Prisma schema update with the project's normal database migration/push process so the `Payment` table exists.
3. Deploy and configure the webhook endpoint in Stripe test mode.
4. Test successful payment, cancellation, declined card, duplicate webhook delivery, and return-to-site before switching to live keys.
5. Confirm the webhook delivery returns HTTP 200 and the wallet is credited once only.
6. Complete applicable business, consumer-protection, tax, shipping, privacy, and mystery-box/gambling-law reviews before accepting live payments.

All wallet top-ups are charged in EUR. The currency switch changes storefront display only; it does not change the checkout charge currency.
