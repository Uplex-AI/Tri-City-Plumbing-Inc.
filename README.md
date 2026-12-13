# Tri City Plumbing Inc.

Public website and office admin for **Tri City Plumbing Inc.**, the plumbing division of Tri City Heating and Cooling Inc. The shop is at 251 Arnold St, Kitchener, ON N2H 6E8. Emergency plumbing is answered 24/7 at 1-888-981-8811 for Kitchener, Waterloo, Cambridge, and Guelph.

The public site keeps the Artisan Home Services page structure: contact strip, navigation, hero, introduction, service cards, work strip, prep guide, featured services, reasons to call, service areas, FAQs, and closing call to action. The office admin keeps the same sections and edit flows. Branding, copy, services, and coverage are Tri City Plumbing.

The app is a Vite React site deployed to **Cloudflare Pages**. API routes are a Pages Function (`functions/api/[[route]].ts`) running Hono. Content, bookings, and enquiry photos live in **Neon** when `DATABASE_URL` is set, and in memory when it is not. Email goes through **Resend**. If Resend is not configured, delivery is recorded as **logged_preview** and is not described as sent.

## Local development

```bash
npm install
npm test
npm run build
npx wrangler pages dev dist --ip 0.0.0.0 --port 8787
```

Copy `.env.example` to `.dev.vars` for local Neon or Resend. With neither set, Pages uses the in-memory store.

The first boot seeds an admin user:

- Email: `info@tricityplumbinginc.com`
- Password: `TriCityAdmin2026!` unless `ADMIN_BOOTSTRAP_PASSWORD` is set

Sign in at `/admin`.

## Cloudflare Pages from GitHub

1. In the Cloudflare dashboard, open **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Choose this GitHub repository and the production branch.
3. Build settings:
   - Framework preset: None
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Pages picks up the `/functions` directory automatically. `functions/api/[[route]].ts` serves `/api/*`. `functions/sitemap.xml.ts` and `functions/robots.txt.ts` serve those files. `wrangler.toml` sets `pages_build_output_dir = "dist"` and does not set a Worker `main` entry.
5. Save and deploy. Later pushes to the production branch build the same way.

Direct upload from this machine, after `npm run build`:

```bash
npx wrangler pages deploy dist --project-name tri-city-plumbing
```

Check the Functions bundle without deploying:

```bash
npx wrangler pages functions build
```

## Environment variables and secrets

In the Pages project, open **Settings → Environment variables**. Add each name for Production and Preview. Mark the secret values as encrypted.

Or from the CLI:

```bash
npx wrangler pages secret put DATABASE_URL --project-name tri-city-plumbing
npx wrangler pages secret put SESSION_SECRET --project-name tri-city-plumbing
npx wrangler pages secret put RESEND_API_KEY --project-name tri-city-plumbing
npx wrangler pages secret put EMAIL_FROM --project-name tri-city-plumbing
npx wrangler pages secret put NOTIFICATION_EMAIL --project-name tri-city-plumbing
npx wrangler pages secret put APP_URL --project-name tri-city-plumbing
```

| Name | What to enter |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string (`sslmode=require`). Tables are created on first boot. Use a database for this site. |
| `SESSION_SECRET` | A random string of at least 16 characters. It signs admin session tokens. |
| `RESEND_API_KEY` | Resend API key. The sending domain must be verified. |
| `EMAIL_FROM` | Verified sender, for example `Tri City Plumbing Inc. <info@tricityplumbinginc.com>`. |
| `NOTIFICATION_EMAIL` | Inbox for new booking notices. `info@tricityplumbinginc.com` is the business address. |
| `APP_URL` | Public origin with no trailing slash, used in links and the sitemap. |

Optional, only before the first request that creates the admin user:

```bash
npx wrangler pages secret put ADMIN_BOOTSTRAP_PASSWORD --project-name tri-city-plumbing
```

Set that before the first boot if you do not want the documented bootstrap password stored.

## Checks

```bash
npm run typecheck
npm test
npm run build
npx wrangler pages functions build
```
