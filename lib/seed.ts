import type { Workspace } from "./types";
import { DEMO_ACCOUNT } from "./demo";

const H = 3600 * 1000;

function at(dayOffset: number, hour: number, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildSeed(): Workspace {
  return {
    profile: {
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      timezone: "Asia/Kolkata (IST)",
      workStart: "09:30",
      workEnd: "18:30",
      memoryEnabled: true,
      onboarded: true,
      notifications: { email: true, inApp: true, push: false },
    },

    tasks: [
      {
        id: "t1",
        title: "Finish Axion automation engine demo flow",
        description:
          "Wire the TRIGGER → CONDITION → ACTION runner so the judges can watch a workflow fire end to end.",
        status: "in_progress",
        priority: "urgent",
        dueAt: at(0, 20, 0),
        category: "Hackathon",
        subtasks: [
          { id: "s1", title: "Trigger evaluation", done: true },
          { id: "s2", title: "Action executor", done: true },
          { id: "s3", title: "Execution log UI", done: false },
        ],
        recurring: "none",
        createdAt: at(-4, 10, 0),
      },
      {
        id: "t2",
        title: "Record 2-minute demo video",
        description: "Screen-record the assistant creating a reminder from a sentence, then the daily briefing.",
        status: "todo",
        priority: "high",
        dueAt: at(1, 18, 0),
        category: "Hackathon",
        subtasks: [
          { id: "s4", title: "Write the demo script", done: true },
          { id: "s5", title: "Record voiceover", done: false },
        ],
        recurring: "none",
        createdAt: at(-3, 12, 0),
      },
      {
        id: "t3",
        title: "Prepare meeting with mentor on project review",
        status: "todo",
        priority: "high",
        dueAt: at(0, 16, 30),
        category: "Meetings",
        subtasks: [],
        recurring: "none",
        createdAt: at(-2, 9, 0),
      },
      {
        id: "t4",
        title: "Review submission checklist",
        description: "Repository public, README complete, demo video link added, all teammates verified.",
        status: "todo",
        priority: "medium",
        dueAt: at(3, 11, 0),
        category: "Hackathon",
        subtasks: [],
        recurring: "none",
        createdAt: at(-1, 15, 0),
      },
      {
        id: "t5",
        title: "Update repository README with architecture diagram",
        status: "todo",
        priority: "medium",
        dueAt: at(-1, 19, 0),
        category: "Hackathon",
        subtasks: [],
        recurring: "none",
        createdAt: at(-5, 11, 0),
      },
      {
        id: "t6",
        title: "Send weekly status update to team",
        status: "done",
        priority: "low",
        dueAt: at(-1, 17, 0),
        category: "Work",
        subtasks: [],
        recurring: "weekly",
        createdAt: at(-6, 10, 0),
        completedAt: at(-1, 16, 40),
      },
      {
        id: "t7",
        title: "Book study room for Thursday",
        status: "done",
        priority: "low",
        dueAt: at(-2, 12, 0),
        category: "Personal",
        subtasks: [],
        recurring: "none",
        createdAt: at(-4, 12, 0),
        completedAt: at(-2, 11, 20),
      },
    ],

    meetings: [
      {
        id: "m1",
        title: "Mentor check-in · Automation track",
        startAt: at(0, 16, 30),
        endAt: at(0, 17, 0),
        attendees: ["Soumyadip Ghara", "Ayan Mula", "Mentor — Keploy"],
        location: "Google Meet",
        videoLink: "https://meet.google.com/a3-demo-link",
        agenda:
          "1. Walk through the Axion assistant\n2. Show the automation runner firing on a new meeting\n3. Agree on what to cut before submission",
        reminderMinutes: 30,
        createdAt: at(-3, 10, 0),
      },
      {
        id: "m2",
        title: "THE KNIGHTMARES · sprint sync",
        startAt: at(1, 10, 0),
        endAt: at(1, 10, 45),
        attendees: ["Soumyadip Ghara", "Ayan Mula", "Sourav Chakraborty", DEMO_ACCOUNT.name],
        location: "Discord voice",
        agenda: "Split the remaining work, review the demo script, lock the submission owner.",
        reminderMinutes: 15,
        createdAt: at(-2, 11, 0),
      },
      {
        id: "m3",
        title: "Demo dry run with team",
        startAt: at(2, 19, 0),
        endAt: at(2, 20, 0),
        attendees: ["THE KNIGHTMARES"],
        location: "Google Meet",
        agenda: "Full rehearsal of the 3-minute pitch and live product walkthrough.",
        reminderMinutes: 30,
        createdAt: at(-1, 18, 0),
      },
      {
        id: "m4",
        title: "Design review · landing page polish",
        startAt: at(-1, 15, 0),
        endAt: at(-1, 15, 30),
        attendees: ["Ayan Mula"],
        location: "Google Meet",
        notes:
          "Agreed to keep the serif display type, tighten card padding on mobile, and remove the second orange CTA in the hero.",
        summary:
          "Design review closed with three changes: tighter mobile card padding, one primary CTA in the hero, and a calmer empty state on the tasks board.",
        reminderMinutes: 10,
        createdAt: at(-4, 9, 0),
      },
    ],

    events: [
      { id: "e1", title: "Deep work · automation engine", startAt: at(0, 9, 30), endAt: at(0, 12, 30), kind: "focus" },
      { id: "e2", title: "Mentor check-in · Automation track", startAt: at(0, 16, 30), endAt: at(0, 17, 0), kind: "meeting", meetingId: "m1" },
      { id: "e3", title: "Submission window opens", startAt: at(2, 0, 0), endAt: at(2, 0, 30), kind: "deadline" },
      { id: "e4", title: "THE KNIGHTMARES · sprint sync", startAt: at(1, 10, 0), endAt: at(1, 10, 45), kind: "meeting", meetingId: "m2" },
      { id: "e5", title: "Gym", startAt: at(1, 7, 0), endAt: at(1, 8, 0), kind: "personal" },
      { id: "e6", title: "Demo dry run with team", startAt: at(2, 19, 0), endAt: at(2, 20, 0), kind: "meeting", meetingId: "m3" },
      { id: "e7", title: "Submission deadline", startAt: at(4, 23, 30), endAt: at(4, 23, 59), kind: "deadline" },
    ],

    reminders: [
      {
        id: "r1",
        title: "Prepare agenda for mentor check-in",
        dueAt: at(0, 16, 0),
        repeat: "none",
        channel: "in_app",
        dismissed: false,
        linkedTaskId: "t3",
        createdAt: at(-3, 10, 0),
      },
      {
        id: "r2",
        title: "Submit Axion project before the window closes",
        dueAt: at(4, 21, 0),
        repeat: "none",
        channel: "email",
        dismissed: false,
        createdAt: at(-2, 9, 0),
      },
      {
        id: "r3",
        title: "Daily standup note",
        dueAt: at(0, 9, 30),
        repeat: "daily",
        channel: "in_app",
        dismissed: false,
        createdAt: at(-6, 9, 0),
      },
      {
        id: "r4",
        title: "Pay electricity bill",
        dueAt: at(-1, 10, 0),
        repeat: "monthly",
        channel: "in_app",
        dismissed: false,
        createdAt: at(-8, 10, 0),
      },
    ],

    emails: [
      {
        id: "em1",
        from: "mentor@keploy.io",
        fromName: "Keploy Mentor Desk",
        subject: "Check-in slot confirmed for today, 4:30 PM IST",
        body:
          `Hi ${DEMO_ACCOUNT.name.split(" ")[0]},\n\nYour mentor check-in for the Automation track is confirmed for today at 4:30 PM IST. Please come ready with a two-minute walkthrough and the single hardest problem you are still stuck on.\n\nIf you can share the repository link beforehand, the mentor will skim it before the call.\n\nRegards,\nMentor Desk`,
        receivedAt: at(0, 8, 40),
        read: false,
        important: true,
        category: "hackathon",
      },
      {
        id: "em2",
        from: "no-reply@homingo.hackdays",
        fromName: "Homingo Hackathon",
        subject: "Submissions open 4 Dec, 12:00 AM IST",
        body:
          "Hello participant,\n\nSubmissions for Edition 01 open on 4 December 2026 at 12:00 AM IST and close on 6 December 2026 at 11:59 PM IST.\n\nWhat you need at submission: a public repository, a demo video under three minutes, and a short write-up of the problem you chose.\n\nGood luck,\nHomingo Team",
        receivedAt: at(-1, 18, 5),
        read: true,
        important: true,
        category: "hackathon",
      },
      {
        id: "em3",
        from: "soumyadip@team.dev",
        fromName: "Soumyadip Ghara",
        subject: "Re: who owns the demo script?",
        body:
          `${DEMO_ACCOUNT.name.split(" ")[0]}, I have drafted the opening 40 seconds. You take the assistant section since you built the tool calling. I will close on the automation runner.\n\nAlso — can we drop the second orange button in the hero? It competes with Get Started.`,
        receivedAt: at(-1, 14, 20),
        read: false,
        important: true,
        category: "work",
      },
      {
        id: "em4",
        from: "ayan@team.dev",
        fromName: "Ayan Mula",
        subject: "Mobile layout notes",
        body:
          "Pushed a branch with the mobile nav drawer. Cards now stack at 390px without horizontal overflow. Please pull before you start on tasks.",
        receivedAt: at(-2, 20, 10),
        read: true,
        important: false,
        category: "work",
      },
      {
        id: "em5",
        from: "billing@cloudhost.in",
        fromName: "CloudHost Billing",
        subject: "Your invoice for November is ready",
        body: "Your invoice of ₹1,180 for November 2026 is attached. It will be auto-charged on 5 December.",
        receivedAt: at(-3, 9, 0),
        read: true,
        important: false,
        category: "finance",
      },
      {
        id: "em6",
        from: "newsletter@designweekly.in",
        fromName: "Design Weekly",
        subject: "Issue 214 · Serif revival in SaaS interfaces",
        body:
          "This week: why funded SaaS products are putting didone serifs back on their marketing pages, and the three spacing rules that make dense dashboards feel calm.",
        receivedAt: at(-4, 7, 30),
        read: true,
        important: false,
        category: "other",
      },
    ],

    notes: [
      {
        id: "n1",
        title: "Axion · judge demo script",
        body:
          "0:00 — Problem: everyone juggles six apps and still forgets things.\n0:20 — Open Axion, type: \"Remind me to call my mentor tomorrow at 5 PM.\"\n0:35 — Show the reminder actually created and listed.\n0:50 — Ask for the daily briefing, show priorities.\n1:20 — Fire the automation: a new meeting creates a prep task.\n2:10 — Close on the architecture and the demo-mode promise.",
        tags: ["hackathon", "demo"],
        createdAt: at(-2, 21, 0),
        updatedAt: at(0, 8, 15),
      },
      {
        id: "n2",
        title: "Mentor feedback · round 1",
        body:
          "Cut features, not polish. Judges score the first 30 seconds. Show one automation working end to end rather than five half-built ones. Make the empty states look intentional.",
        tags: ["mentor", "feedback"],
        createdAt: at(-3, 17, 30),
        updatedAt: at(-3, 17, 30),
      },
      {
        id: "n3",
        title: "Architecture sketch",
        body:
          "Next.js App Router → server actions → Supabase Postgres with row-level security per user. AI layer behind a provider interface: simulated adapter today, real LLM tomorrow. Background jobs drive reminders and automations.",
        tags: ["architecture"],
        createdAt: at(-5, 11, 0),
        updatedAt: at(-4, 12, 0),
      },
    ],

    memories: [
      {
        id: "mem1",
        key: "Working hours",
        value: "Prefers deep work between 9:30 AM and 12:30 PM; keeps meetings after 4 PM.",
        category: "preference",
        approved: true,
        createdAt: at(-6, 10, 0),
      },
      {
        id: "mem2",
        key: "Current project",
        value: "Axion — AI personal staff, submitted to Homingo Hackathon Edition 01, Automation track.",
        category: "project",
        approved: true,
        createdAt: at(-6, 10, 5),
      },
      {
        id: "mem3",
        key: "Mentor contact",
        value: "Mentor check-ins happen on Google Meet, usually 30 minutes, late afternoon IST.",
        category: "contact",
        approved: true,
        createdAt: at(-3, 10, 10),
      },
      {
        id: "mem4",
        key: "Daily routine",
        value: "Writes a standup note at 9:30 AM, reviews tasks before ending the day.",
        category: "routine",
        approved: true,
        createdAt: at(-5, 9, 40),
      },
    ],

    automations: [
      {
        id: "a1",
        name: "Meeting prep assistant",
        description: "Whenever a meeting is scheduled, create a preparation task and remind me 30 minutes before.",
        enabled: true,
        runs: 12,
        lastRunAt: at(-1, 15, 0),
        createdAt: at(-6, 10, 0),
        steps: [
          { id: "a1s1", type: "trigger", label: "When a meeting is scheduled" },
          { id: "a1s2", type: "condition", label: "If the meeting starts in the next 48 hours" },
          { id: "a1s3", type: "action", label: "Create task: prepare for the meeting" },
          { id: "a1s4", type: "action", label: "Send reminder 30 minutes before" },
        ],
      },
      {
        id: "a2",
        name: "Important email digest",
        description: "When an important email arrives, summarize it and notify me in the app.",
        enabled: true,
        runs: 34,
        lastRunAt: at(0, 8, 40),
        createdAt: at(-6, 10, 20),
        steps: [
          { id: "a2s1", type: "trigger", label: "When an email marked important arrives" },
          { id: "a2s2", type: "action", label: "Summarize the email in two lines" },
          { id: "a2s3", type: "action", label: "Notify me in the app" },
        ],
      },
      {
        id: "a3r",
        name: "Morning briefing",
        description: "Every morning at 8 AM, generate today's schedule and surface the top priorities.",
        enabled: true,
        runs: 6,
        lastRunAt: at(0, 8, 0),
        createdAt: at(-6, 10, 40),
        steps: [
          { id: "a3s1", type: "trigger", label: "Every day at 8:00 AM" },
          { id: "a3s2", type: "action", label: "Generate today's schedule" },
          { id: "a3s3", type: "action", label: "Display daily priorities" },
        ],
      },
      {
        id: "a4",
        name: "Overdue task rescue",
        description: "When a task becomes overdue, notify me and suggest a new deadline.",
        enabled: false,
        runs: 3,
        lastRunAt: at(-2, 19, 0),
        createdAt: at(-5, 16, 0),
        steps: [
          { id: "a4s1", type: "trigger", label: "When a task becomes overdue" },
          { id: "a4s2", type: "action", label: "Notify me in the app" },
          { id: "a4s3", type: "action", label: "Suggest a new deadline" },
        ],
      },
    ],

    executions: [
      {
        id: "x1",
        automationId: "a1",
        ranAt: at(-1, 15, 0),
        status: "success",
        message: "Created task “Prepare meeting with mentor on project review” and set a 30-minute reminder.",
      },
      {
        id: "x2",
        automationId: "a2",
        ranAt: at(0, 8, 40),
        status: "success",
        message: "Summarized “Check-in slot confirmed for today, 4:30 PM IST” and notified in app.",
      },
      {
        id: "x3",
        automationId: "a3r",
        ranAt: at(0, 8, 0),
        status: "success",
        message: "Briefing generated: 3 meetings, 5 open tasks, 1 overdue item.",
      },
      {
        id: "x4",
        automationId: "a4",
        ranAt: at(-2, 19, 0),
        status: "failed",
        message: "Could not suggest a deadline: the task has no estimated duration.",
      },
    ],

    activity: [
      { id: "l1", at: at(0, 8, 40), actor: "automation", action: "Important email digested", detail: "Mentor check-in email summarized" },
      { id: "l2", at: at(0, 8, 0), actor: "automation", action: "Daily briefing generated", detail: "3 meetings · 5 open tasks" },
      { id: "l3", at: at(-1, 16, 40), actor: "user", action: "Task completed", detail: "Send weekly status update to team" },
      { id: "l4", at: at(-1, 15, 0), actor: "ai", action: "Meeting summary saved", detail: "Design review · landing page polish" },
      { id: "l5", at: at(-2, 11, 20), actor: "user", action: "Task completed", detail: "Book study room for Thursday" },
      { id: "l6", at: at(-2, 9, 0), actor: "ai", action: "Reminder created", detail: "Prepare agenda for mentor check-in" },
    ],

    messages: [
      {
        id: "msg1",
        role: "assistant",
        at: new Date(Date.now() - 40 * H).toISOString(),
        content:
          `Morning, ${DEMO_ACCOUNT.name.split(" ")[0]}. You have a mentor check-in at 4:30 PM today and the Axion automation demo is your highest-priority task. Want me to block deep work this morning?`,
      },
    ],
  };
}
