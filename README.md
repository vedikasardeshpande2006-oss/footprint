# Footprint Perfumes

A modern, premium e-commerce storefront for a fragrance brand, built with
Next.js 14 (App Router), Tailwind CSS, Supabase, and Razorpay.

## Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide icons
- **State**: Zustand (cart), React Hook Form + Zod (checkout validation)
- **Backend**: Supabase (Postgres + Auth + Storage)
- **Payments**: Razorpay, with server-side signature verification
- **Order sync**: Google Sheets via a Google Apps Script Web App
- **Deployment**: Vercel

## 1. Install

```bash
npm install
```

## 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run `supabase/schema.sql`. This creates the
   `products`, `orders`, `order_items`, and `wishlist` tables, enables Row
   Level Security, and seeds 6 sample products.
3. In **Storage**, create a public bucket named `product-images` (used by
   the admin dashboard's image upload).
4. In **Authentication -> Providers**, enable **Email** and **Google** if
   you want customer accounts (wishlist, order history). The storefront
   and checkout work as guest checkout without this.
5. Copy your Project URL, anon key, and service_role key into `.env.local`
   (see `.env.example`).

**Why RLS matters here**: `products` is publicly readable, but `orders` and
`order_items` have no public policies at all — every write to those tables
happens server-side with the service role key, and only after the Razorpay
signature is verified. A client can never insert a fake "paid" order.

## 3. Set up Razorpay

1. Create an account at [razorpay.com](https://razorpay.com) and grab your
   test API keys from **Settings -> API Keys**.
2. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and
   `NEXT_PUBLIC_RAZORPAY_KEY_ID` to `.env.local`.
3. The payment flow is: `POST /api/razorpay/create-order` (server
   recomputes the total from the DB, ignoring any client-sent price) →
   Razorpay Checkout opens → on success, `POST /api/razorpay/verify` checks
   the HMAC signature server-side, and **only then** saves the order as
   `paid`, decrements stock, and syncs to Google Sheets.
4. Switch to live keys when you're ready to accept real payments.

## 4. Set up Google Sheets sync

1. Create a Google Sheet for orders.
2. Open **Extensions -> Apps Script**, paste in the contents of
   `supabase/google-apps-script.js`.
3. Set `SHARED_SECRET` in the script to a random string.
4. Deploy as a **Web App** (Execute as: Me, Who has access: Anyone).
5. Copy the deployment URL into `GOOGLE_SHEETS_WEBHOOK_URL`, and the same
   secret into `GOOGLE_SHEETS_WEBHOOK_SECRET` in `.env.local`.

No Google credentials are ever sent to the browser — the sheet is only
written to from the `/api/razorpay/verify` route, after payment succeeds.

## 5. Admin dashboard

Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (any long random string) in
`.env.local`. Visit `/admin/login` to sign in. `middleware.ts` gates every
`/admin/*` route behind a signed session cookie.

This is a lightweight password gate suitable for a single-operator store.
For multiple admin users with individual accounts, swap it for Supabase
Auth with an `is_admin` flag on the `users` table.

## 6. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000`. Admin dashboard at `/admin`.

## 7. Deploy to Vercel

1. Push this repo to GitHub.
2. Import the repo at [vercel.com/new](https://vercel.com/new).
3. Add every variable from `.env.example` in **Project Settings ->
   Environment Variables** (use your production Supabase/Razorpay values).
4. Set `NEXT_PUBLIC_SITE_URL` to your production domain — it's used by
   `sitemap.ts`, `robots.ts`, and Open Graph metadata.
5. Deploy. Vercel builds the App Router project automatically; no extra
   build config is needed.
6. Switch Razorpay to live mode keys once you've tested checkout end to end
   in test mode.

## What's implemented vs. stubbed

**Implemented end to end**: product catalog, shop filters/search/sort,
product detail pages with notes and image gallery, cart (persisted client
side), checkout with Zod-validated form, full Razorpay create → pay →
verify → save flow, stock decrement, Google Sheets sync, order success
page, admin dashboard (stats, product CRUD with image upload, order status
updates, derived customer list), dynamic sitemap/robots, SEO metadata.

**Stubbed / left as extension points** (called out in code comments where
relevant):
- Coupon codes — UI field exists on cart/checkout, no backend logic yet.
- Wishlist — schema + RLS policy exist; UI page is not built out.
- Recently viewed — not implemented.
- Customer accounts — Supabase Auth is wired in `lib/supabase/*`, but no
  login/signup UI is built (checkout is guest-only).
- Newsletter — form posts nowhere real yet; wire to a `subscribers` table
  or your ESP of choice.
- Product images use `placehold.co` placeholders — replace with real
  photography uploaded via the admin dashboard's Storage upload.

## Folder structure

```
app/              routes (App Router)
  admin/          password-protected admin dashboard
  api/            Razorpay + admin API routes
components/       layout, product, cart, admin UI
lib/              supabase clients, utils, zod schemas
hooks/            zustand cart store
actions/          server actions (products, orders)
services/         data-fetching + Google Sheets integration
types/            shared TypeScript types
supabase/         schema.sql + Apps Script source
```
