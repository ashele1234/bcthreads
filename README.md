# BC Threads Eko Polo

A shop for one product, run on Cloudflare with Paystack payments.

Needs Node.js 22.19 or newer.

## 1. Get your Paystack test key

1. Sign in at https://dashboard.paystack.com (create an account if you need one).
2. Switch the dashboard to **Test Mode**.
3. Open **Developers** (older dashboards: Settings, then API Keys & Webhooks).
4. Copy the **test secret key**. It starts with `sk_test_`.

If the key is hidden, generating a new one replaces the old one for anything already using it.
Never send a secret key to anyone or upload it to GitHub.

## 2. Put it online

```
npm install
npx wrangler login
npm run deploy
npx wrangler secret put PAYSTACK_SECRET_KEY
npx wrangler secret put ADMIN_PASSWORD
```

Paste your test key at the first prompt. At the second, choose a password of at least 12 characters.
The deploy also creates the database (Cloudflare D1) that holds orders and stock.

## 3. Tell Paystack where to report payments

In Paystack, **Developers > API configuration**, set the webhook URL to
`https://YOUR-SITE/api/webhook`. Do this in Test Mode and again in Live Mode.
Without it, a payment can be missed if the buyer closes the page early.

## 4. Fill in your shop

Open `https://YOUR-SITE/admin` and sign in. Enter stock per size, delivery fee per state,
the size chart and any discount codes. Orders appear on the same page; mark them sent there.

## 5. Email alerts (optional)

Create a free account at https://resend.com with the address that should get the alerts, make an API key, then:

```
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put ORDER_EMAIL
```

Without your own domain in Resend, alerts can only go to your Resend account address.

## 6. Visitor statistics (optional)

In Cloudflare, open Web Analytics, add your site and copy the token. Before deploying:

```
NEXT_PUBLIC_CF_ANALYTICS_TOKEN=your-token NEXT_PUBLIC_SITE_URL=https://YOUR-SITE npm run deploy
```

`NEXT_PUBLIC_SITE_URL` also makes shared links show the preview picture.

## 7. Go live

Place a test order. Then run `npx wrangler secret put PAYSTACK_SECRET_KEY` again with your
**live** key (`sk_live_...`).

## Check before launch

Read the Privacy, Returns and Terms pages (`app/privacy`, `app/returns`, `app/terms`).
They are drafts written from your shop's details, not legal advice.

## Deploy from GitHub instead

Create a Worker in Cloudflare from your repository, build command `npm run build`, deploy command
`npx wrangler deploy`. Add the secrets under Settings, Variables and Secrets.

## Test on your computer

Copy `.dev.vars.example` to `.dev.vars`, fill it in, then `npm run preview`.

## Change things

Price, sizes, delivery time, phone and social links are in `app/config.ts`. Deploy again after changing.

Colours: set `PALETTE` in `app/config.ts` to `tech` (deep teal, fog gray, lime), `trust` (navy, almond,
red-orange, mango), `warm` (olive, terra cotta, beige, brown) or `luxury` (beige, gray, dark brown).
The colour values are near the top of `app/globals.css`. The share picture (`app/opengraph-image.png`) does not change with the palette.
To sell the tank top, add it to `PRODUCTS` there and give it a Buy button in `app/Shop.tsx`.

## Photos

Lookbook: add to `public/lookbook/` and set paths in `app/lookbook.ts`.
Model carousel: add to `public/models/` and set paths in `app/collection/models.ts`.
Each section stays hidden until it has a photo.
