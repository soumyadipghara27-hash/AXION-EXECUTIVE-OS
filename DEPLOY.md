# A3 — deploy in one step

This archive contains two things:

- **`out/`** — the finished static build. Every page, the AI assistant, tasks, calendar,
  automations and the demo data are already inside. No build step, no keys.
- **everything else** — the full Next.js source, so you can run or extend it.

## Option 1 — Netlify Drop (fastest, no account)

1. Go to https://app.netlify.com/drop
2. Drag the **`out`** folder (not this whole archive).
3. You get a live URL in about ten seconds.

## Option 2 — Cloudflare Pages

1. https://dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets
2. Drag the **`out`** folder.
3. Live at `<project-name>.pages.dev`.

## Option 3 — run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Sign in with any email and a password of 6+ characters, or press
**Explore the demo** — the workspace is pre-filled with sample data.

## Rebuilding the static site

```bash
npm run build        # writes out/
```

`next.config.mjs` is set to `output: "export"`. To restore the server build
(middleware, route protection), delete `output`/`trailingSlash` from that file and
rename `middleware.ts.bak` back to `middleware.ts`.

## Optional — real Supabase backend

The app runs in clearly-labelled demo mode with no configuration. To switch it to
real auth and Postgres:

1. Run `supabase/migrations/0001_a3_schema.sql` in your Supabase project's SQL editor.
   It creates an isolated `a3` schema: 18 tables, foreign keys, indexes and row-level
   security scoped per user.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Rebuild. Sign-up and login now use Supabase Auth.

## What is simulated

- The AI is a **deterministic simulated engine**, not a language model. It parses
  intent and slots with rules, then calls the same tool interface a real LLM would.
  The UI says so in the assistant header and in Settings.
- Gmail and Google Calendar are **not connected**. The app reports them as not
  connected and never claims otherwise.
- Emails are drafted and saved. Nothing is ever sent.
