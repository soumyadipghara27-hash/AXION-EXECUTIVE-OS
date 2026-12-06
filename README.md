# AXION — A Personal Staff for Everyone

**Your Life, Organized. Your Work, Automated.**

AXION is an AI personal assistant that actually does the work: it schedules meetings, creates tasks, sets reminders, drafts emails, builds your daily briefing and runs your automations — from one sentence of plain language.

Built for the Homingo Hackathon, Edition 01 — **Automation track**.

---

## Problem

Everyone runs their life across six apps: a calendar, a task list, a mailbox, a notes app, a reminders app and a chat window. Nothing talks to anything else, so the actual work — deciding what matters today and remembering to do it — falls on you. Existing assistants answer questions; they rarely finish the job.

## Solution

A3 is a single conversational surface backed by real tools. When you say *"remind me to call my mentor tomorrow at 5 PM"*, A3 parses the intent, extracts the date, creates the reminder in the database, writes an activity log entry and confirms what it did. Nothing is described rather than done, and nothing sensitive happens without your approval.

---

## Core features

| Area | What works |
| --- | --- |
| **AI assistant** | 10 intents, slot extraction (dates, times, priorities), tool calling, streaming-style replies, confirmation gate on sensitive actions, voice input where the browser supports it |
| **Tasks** | Full CRUD, priorities, due dates, categories, subtasks, recurrence, search, filter, drag-and-drop between status columns |
| **Calendar** | Day / week / month views, event creation, four event kinds |
| **Meetings** | Scheduling, attendees, agenda, video link, per-meeting reminder offset, conflict detection, summary generation from notes |
| **Reminders** | One-time and recurring, snooze, dismiss, history, channel selection |
| **Emails** | Search, filters, reader, one-click summary, suggested reply, drafts (never sent) |
| **Notes & memory** | Notes with tags; user-controlled memory with inline edit, delete and a global on/off switch |
| **Automations** | Trigger → condition → action builder, enable/pause, run now, execution history with failures |
| **Daily briefing** | Meetings, due tasks, overdue items, reminders, deadlines, a recommended order and the reasoning behind it |
| **Activity** | Unified timeline of user, AI, automation and system actions |

## Advanced features

1. AI smart scheduling with conflict detection
2. Natural-language task and reminder creation
3. AI email summarisation and reply suggestion
4. Meeting preparation assistant
5. Automatic follow-up and prep task creation
6. Daily productivity score
7. Smart priority ordering with an explanation
8. Context-aware, user-controlled memory
9. Visual automation builder
10. Unified activity timeline

---

## Tech stack

- **Framework** — Next.js 14 (App Router), React 18, TypeScript
- **Styling** — Tailwind CSS with a custom design system, Lucide icons
- **Data** — Supabase (Postgres + Auth) via `@supabase/ssr`, with a local demo adapter
- **AI** — provider-agnostic adapter; ships with a deterministic simulated engine
- **Deployment** — Vercel (Next.js server rendering, API routes, and scheduled automations)

## Architecture

```
Browser (Next.js App Router)
   │
   ├── /                    landing page
   ├── /login /signup       auth (Supabase when configured)
   ├── /onboarding          three-step preference capture
   └── /app/*               protected workspace
         │
         ├── WorkspaceProvider   state, persistence, CRUD, activity log
         ├── AI adapter          intent → tool calls → effects
         └── Supabase client     Postgres with row-level security
```

The AI layer is deliberately separated:

```
lib/ai.ts
  extractDateTime()  extractPriority()  cleanTitle()
  respond(input, ctx) → { reply, toolCalls, effects, pendingConfirm }
```

`respond()` is pure: it returns *effects* (create a task, create a reminder, …) that the UI applies through the store. Swapping the simulated engine for a real LLM means implementing the same contract against `TOOL_DEFINITIONS` — no page changes.

## Database

`supabase/migrations/0001_a3_schema.sql` creates an isolated `a3` schema with 18 tables:

`users`, `user_profiles`, `conversations`, `messages`, `tasks`, `subtasks`, `calendar_events`, `meetings`, `reminders`, `emails`, `notes`, `user_memories`, `automations`, `automation_steps`, `automation_executions`, `notifications`, `activity_logs`, `connected_accounts`.

It includes primary keys, foreign keys with cascade rules, check constraints, `updated_at` triggers, 13 indexes, and row-level security on every table scoped to `a3.current_user_id()`, so one user can never read another user's rows.

### ER overview

```
users ─┬─ user_profiles (1:1)
       ├─ conversations ── messages
       ├─ tasks ── subtasks
       ├─ meetings ── calendar_events
       ├─ reminders ──┐
       ├─ emails      │
       ├─ notes       │
       ├─ user_memories
       ├─ automations ─┬─ automation_steps
       │               └─ automation_executions
       ├─ notifications
       ├─ activity_logs
       └─ connected_accounts
```

## Setup

```bash
npm install
cp .env.example .env.local     # optional — the app runs without it
npm run dev                    # http://localhost:3000
```

### Deployment

This is a full Next.js application with middleware and server API routes, so it
cannot run as-is on GitHub Pages. Deploy it to Vercel instead; see
[DEPLOY.md](./DEPLOY.md) for setup and environment-variable requirements.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Supabase anon key (browser-safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Server-only, for background jobs |
| `AI_PROVIDER` | No | `simulated` (default) or a real provider |
| `OPENAI_API_KEY` | No | Only when `AI_PROVIDER` is a real LLM |

With no variables set the app runs in **Demo Mode**: auth is a local session and data lives in the browser.

### Connecting Supabase

1. Create a project (or use an existing one).
2. Run `supabase/migrations/0001_a3_schema.sql` in the SQL editor.
3. Set the two `NEXT_PUBLIC_` variables.
4. Sign up — A3 now uses Supabase Auth and Postgres with RLS.

### Connecting Google Calendar / Gmail

Not enabled by default. Add OAuth credentials, store tokens in `a3.connected_accounts`, and swap the corresponding adapter in `lib/`. Until then the app reports these integrations as **not connected** — it never pretends they are.

## Demo instructions

1. Open the app and press **Explore the demo**, or sign in with any email and a 6+ character password.
2. The workspace is pre-filled with realistic sample tasks, meetings, reminders, emails, notes, memories and four automations.
3. Everything is labelled **Demo mode** in the sidebar and in Settings.

### Demo script for judges (3 minutes)

| Time | Action |
| --- | --- |
| 0:00 | *"Everyone runs their life across six apps. A3 replaces the switching."* |
| 0:20 | In the assistant, type **"Remind me to call my mentor tomorrow at 5 PM."** — a real reminder appears in Reminders and in Activity. |
| 0:50 | Type **"Schedule a meeting with my team tomorrow at 10 AM."** — note A3 asks for confirmation before inviting people, then creates the meeting and the calendar event. |
| 1:20 | Open **Daily Briefing** — meetings, due work, overdue items and a recommended order with the reasoning shown. |
| 1:50 | Open **Automations**, hit **Run now** on *Meeting prep assistant* — the execution appears in History with its outcome. |
| 2:20 | Open **Notes & Memory** — show that memory is visible, editable and switchable off. |
| 2:40 | Close on the architecture: tool calling, RLS, and an AI adapter you can swap without touching the UI. |

## API surface

All mutations run through the workspace store, which maps 1:1 onto REST/Postgres operations:

| Tool | Effect |
| --- | --- |
| `createTask` | inserts a task |
| `createReminder` | inserts a reminder |
| `createMeeting` | inserts a meeting + calendar event |
| `draftEmail` | inserts a draft email |
| `summarizeText` | returns a summary (no write) |
| `generateDailyPlan` | reads tasks, meetings, reminders |
| `searchNotes` | reads notes and memories |
| `runAutomation` | inserts an execution, bumps the run count |
| `generateReport` | reads tasks and meetings |

## Security & privacy

- Server-side authorization and middleware-protected routes
- Row-level security on all 18 tables
- Secrets only in server environment variables
- Input validation on every form and tool
- Confirmation before meetings and automations
- Emails are drafted, never sent
- Memory is opt-in and fully user-controlled
- Audit trail on every action

## Testing

`npm run build` runs a full type check. Manual QA covers: authentication and route protection, task CRUD and drag-and-drop, reminder snooze/dismiss, calendar views, meeting conflict detection, AI intent recognition for all 10 intents, tool-call side effects, automation runs and failures, empty and error states, and mobile layout at 390 px.

## Roadmap

1. Real LLM provider with structured tool calling
2. Google Calendar and Gmail OAuth
3. Background job runner for reminders and scheduled automations
4. Push notifications
5. Shared workspaces for teams
6. Mobile apps

---

© 2026 A3. Demo data is simulated and labelled as such.
