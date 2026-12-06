# Deploy AXION Executive OS

## GitHub Pages is not a supported host

This project is a Next.js 14 application, not a static HTML/CSS/JS site. It uses
Next.js middleware and server API routes for authentication, AI requests,
telemetry, and scheduled automation. GitHub Pages only hosts static files; it
does not run the Next.js server or API routes. The repository has no root
`index.html`, so serving the repository on Pages can show the README instead of
the application.

Do not add `basePath: "/AXION-EXECUTIVE-OS/"` or enable `output: "export"` for
GitHub Pages: neither makes the server features available there.

## Deploy to Vercel (recommended)

The repository already includes `vercel.json` with an hourly automation cron.
Vercel detects the Next.js framework and builds the app with its standard
Next.js build command.

1. Import `soumyadipghara27-hash/AXION-EXECUTIVE-OS` at
   [vercel.com/new](https://vercel.com/new).
2. Keep the detected Next.js framework, build command, and output settings.
   Do not set a static output directory.
3. If you want demo mode, no environment variables are required.
4. For Supabase authentication and persistence, add
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the Vercel
   project's Environment Variables. Run the SQL migrations in `supabase/migrations`
   against your Supabase project.
5. To enable the scheduled automation cron, also set
   `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` in the Vercel project's
   Production Environment Variables. Keep the service-role key and cron secret
   server-only; never prefix them with `NEXT_PUBLIC_`.
6. Optionally set `GEMINI_API_KEY` to enable Gemini for assistant requests. The
   deterministic assistant works without it.
7. Deploy. Once the GitHub repository is connected, pushes to the production
   branch deploy automatically.

The cron in `vercel.json` calls `/api/cron/automations` hourly. It needs the
Supabase URL, anon key, service-role key, and cron secret to execute scheduled
automations.

## Deploy from a terminal

After installing the Vercel CLI and logging in:

```bash
vercel
vercel --prod
```

Set environment variables in the Vercel project settings or with the Vercel
CLI before deploying production.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. With no environment variables, the app uses local
demo mode.
