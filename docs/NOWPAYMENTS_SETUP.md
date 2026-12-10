# NOWPayments crypto checkout setup

Maison Rips uses NOWPayments hosted crypto invoices for wallet top-ups. Customers are redirected to the provider invoice page and may select an available cryptocurrency. Wallet credit occurs only after a valid signed IPN callback with final `finished` status and matching invoice, order, amount, and EUR currency.

## Merchant approval comes first

Create a NOWPayments merchant account and disclose the actual Maison Rips business model, including mystery-box mechanics, prize odds, item values, and any resale/marketplace features. Obtain written confirmation that the provider will onboard and process this exact business model in the countries where you sell. Do not disguise the business category or attempt to bypass a provider risk review. Crypto processing does not avoid legal or compliance rules.

## Environment variables

Set these in the production hosting dashboard. Never commit real values:

- `NOWPAYMENTS_API_KEY`: API key from your NOWPayments merchant account.
- `NOWPAYMENTS_IPN_SECRET`: IPN secret generated in the NOWPayments dashboard.
- `NEXT_PUBLIC_APP_URL`: canonical HTTPS site origin, without a trailing slash.
- `AUTH_SECRET`: a cryptographically random secret used to sign login sessions.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `ADMIN_NAME`: credentials for the safe `npm run admin:create` bootstrap. Use a unique password of at least 12 characters.

## IPN webhook

Configure the IPN callback URL in the NOWPayments dashboard as:

`https://YOUR-DOMAIN/api/nowpayments/webhook`

The endpoint verifies the `x-nowpayments-sig` header using HMAC-SHA512 over the recursively key-sorted JSON body. It checks the signed internal order ID, EUR amount, and currency; when the callback includes an invoice ID, it is checked against the stored invoice. Only final `finished` status credits the wallet. Duplicate notifications cannot credit the same payment twice.

Allow provider callbacks through your hosting firewall/WAF. Do not expose the API key or IPN secret in browser code.

## Launch sequence

1. Obtain written merchant approval for the actual mystery-box business model and intended sales territories.
2. Configure the environment variables above.
3. Apply the Prisma schema update so the NOWPayments invoice/payment ID fields exist: `npx prisma db push`.
4. Run `npm run admin:create` if an administrator account still needs to be created or rotated.
5. Configure the IPN callback URL and secret in NOWPayments.
6. Use the provider's test/sandbox process if enabled for your account, then test paid, underpaid, expired, failed, duplicate callback, and return-to-site scenarios.
7. Verify a completed on-chain payment is credited exactly once and no browser return alone credits the wallet.
8. Complete applicable business, consumer-protection, tax, shipping, privacy, age, and mystery-box/gambling-law reviews before accepting live payments.

All wallet top-ups are priced in EUR. The customer pays in a supported cryptocurrency at the rate shown on the NOWPayments invoice. The storefront currency selector does not change the EUR base amount.
