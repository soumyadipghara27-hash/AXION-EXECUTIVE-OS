# Deploy AXION Executive OS

## GitHub Pages: static demo

GitHub Pages hosts a static demo of this app at
<https://soumyadipghara27-hash.github.io/AXION-EXECUTIVE-OS/>. The GitHub Actions
workflow in `.github/workflows/deploy-pages.yml` exports the Next.js pages to
`out/`, applies the repository subpath, disables Jekyll processing, and deploys
that output whenever `main` is updated.

The static build intentionally excludes Next.js middleware and API routes,
because GitHub Pages cannot run a server. It uses demo mode with browser-local
data: Supabase authentication/persistence, Gemini, server telemetry, and
scheduled automations are unavailable. Data stays in that browser and is not
shared with other devices.

To enable deployment:

1. Open the repository's **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push a commit to `main`, or run **Deploy static demo to GitHub Pages** from
   the **Actions** tab.
4. Wait for the workflow's build and deploy jobs to complete. The Pages URL
   should then show the app instead of the repository README.

## Vercel: full app

Use Vercel if you need the full Next.js server, APIs, middleware, Supabase
backend, or scheduled automations.

1. Import `soumyadipghara27-hash/AXION-EXECUTIVE-OS` at
   [vercel.com/new](https://vercel.com/new).
2. Keep the detected Next.js framework, build command, and output settings.
   Do not set a static output directory.
3. Demo mode needs no environment variables. For Supabase authentication and
   persistence, configure `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then run the SQL migrations in
   `supabase/migrations`.
4. To enable scheduled automations, configure `SUPABASE_SERVICE_ROLE_KEY` and
   `CRON_SECRET` as server-only production environment variables. Never expose
   either with a `NEXT_PUBLIC_` prefix.
5. Optionally set `GEMINI_API_KEY` to enable Gemini assistant requests.

The existing `vercel.json` calls `/api/cron/automations` hourly. That feature
requires the Supabase URL, anon key, service-role key, and cron secret.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. With no environment variables, the app uses local
demo mode.
