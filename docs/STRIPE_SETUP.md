# Stripe Checkout setup

Maison Rips uses Stripe-hosted Checkout for wallet top-ups. The browser never credits a wallet directly: the wallet is credited only by the signed webhook after Stripe confirms a paid Checkout Session.

## Environment variables

Set these in the production hosting dashboard (never commit real values):

- `STRIPE_SECRET_KEY`: Stripe secret API key. Start with an `sk_test_` key for testing; use `sk_live_` only after completing the launch checklist.
- `STRIPE_WEBHOOK_SECRET`: signing secret for the webhook endpoint below.
- `NEXT_PUBLIC_APP_URL`: canonical HTTPS origin of the deployed site, without a trailing slash.
- `AUTH_SECRET`: a cryptographically random secret used to sign login sessions.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `ADMIN_NAME`: credentials for the safe `npm run admin:create` bootstrap. Use a unique password of at least 12 characters. Never commit them.

## Stripe webhook

Create a webhook endpoint in Stripe pointing to:

`https://YOUR-DOMAIN/api/stripe/webhook`

Subscribe to:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

Copy that endpoint's signing secret into `STRIPE_WEBHOOK_SECRET`. Test-mode and live-mode webhook secrets are different. Do not use the local Stripe CLI secret in production.

## Launch sequence

1. Configure the variables above in the hosting provider.
2. Apply the Prisma schema with the project's normal migration/push process so the `Payment` table exists.
3. Run `npm run admin:create` to create or rotate the administrator safely; this does not erase customer data.
4. Run the incremental catalogue top-up if required; do not run the destructive full seed on an existing database.
5. Deploy and configure the webhook endpoint in Stripe test mode.
6. Test successful payment, cancellation, declined card, duplicate webhook delivery, and return-to-site before switching to live keys.
7. Confirm the webhook delivery returns HTTP 200 and the wallet is credited once only.
8. Complete applicable business, consumer-protection, tax, shipping, privacy, and mystery-box/gambling-law reviews before accepting live payments.

All wallet top-ups are charged in EUR. The currency switch changes storefront display only; it does not change the checkout charge currency.
