import type { ChatMessage, Priority, Task, Workspace } from "./types";
import { fmtDate, fmtTime } from "./utils";

/**
 * Shared assistant contract and deterministic parser used when server Gemini
 * is not configured or cannot be reached.
 */

export interface ToolCall {
  name: string;
  ok: boolean;
  summary: string;
}

export interface AssistantResult {
  reply: string;
  toolCalls: ToolCall[];
  pendingConfirm?: { tool: string; args: Record<string, unknown>; label: string } | null;
  suggestions?: string[];
  effects?: Effect[];
  engine?: "gemini" | "simulated";
}

export const TOOL_DEFINITIONS = [
  { name: "createTask", description: "Create a task with title, priority and due date." },
  { name: "createReminder", description: "Create a reminder at a specific date and time." },
  { name: "createMeeting", description: "Schedule a meeting with attendees and duration." },
  { name: "draftEmail", description: "Draft an email for review. Never sends." },
  { name: "summarizeText", description: "Summarize supplied text or an email thread." },
  { name: "generateDailyPlan", description: "Build today's plan from tasks and meetings." },
  { name: "searchNotes", description: "Search notes and stored memories." },
  { name: "runAutomation", description: "Execute an enabled automation workflow." },
  { name: "generateReport", description: "Report on productivity and workload." },
  { name: "listTasks", description: "List open tasks and their due dates." },
];

const HOUR = 3600 * 1000;

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

function nextWeekday(from: Date, target: number) {
  const d = new Date(from);
  const diff = (target - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d;
}

export function extractDateTime(text: string, now = new Date()): Date | null {
  const t = text.toLowerCase();
  let base: Date | null = null;

  if (/\btomorrow\b/.test(t)) {
    base = new Date(now);
    base.setDate(base.getDate() + 1);
  } else if (/\btoday\b|\btonight\b/.test(t)) {
    base = new Date(now);
  } else if (/\bday after tomorrow\b/.test(t)) {
    base = new Date(now);
    base.setDate(base.getDate() + 2);
  } else {
    const inMatch = t.match(/\bin\s+(\d+)\s*(minute|minutes|min|hour|hours|hr|day|days|week|weeks)\b/);
    if (inMatch) {
      const n = parseInt(inMatch[1], 10);
      const unit = inMatch[2];
      const ms = unit.startsWith("min") ? n * 60000 : unit.startsWith("hour") || unit === "hr" ? n * HOUR : unit.startsWith("day") ? n * 86400000 : n * 7 * 86400000;
      return new Date(now.getTime() + ms);
    }

    const nextDay = t.match(/\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
    if (nextDay) {
      const idx = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].indexOf(nextDay[1]);
      base = nextWeekday(now, idx);
    }

    if (!base) {
      const monthMatch = t.match(
        /\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/,
      );
      const monthMatch2 = t.match(
        /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\b/,
      );
      if (monthMatch) {
        const day = parseInt(monthMatch[1], 10);
        const m = MONTHS.indexOf(monthMatch[2]);
        base = new Date(now.getFullYear(), m, day);
      } else if (monthMatch2) {
        const m = MONTHS.indexOf(monthMatch2[1]);
        const day = parseInt(monthMatch2[2], 10);
        base = new Date(now.getFullYear(), m, day);
      } else {
        const numeric = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
        if (numeric) {
          const day = parseInt(numeric[1], 10);
          const m = parseInt(numeric[2], 10) - 1;
          const y = numeric[3] ? parseInt(numeric[3], 10) : now.getFullYear();
          base = new Date(y < 100 ? 2000 + y : y, m, day);
        }
      }
    }
  }

  const timeMatch = t.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const military = t.match(/\bat\s+(\d{1,2}):(\d{2})\b/);
  const bareHour = t.match(/\bat\s+(\d{1,2})\b(?!\s*(?:am|pm|:))/);

  if (!base && !timeMatch && !military && !bareHour) return null;
  const d = base ? new Date(base) : new Date(now);

  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10) % 12;
    if (timeMatch[3] === "pm") h += 12;
    d.setHours(h, timeMatch[2] ? parseInt(timeMatch[2], 10) : 0, 0, 0);
  } else if (military) {
    d.setHours(parseInt(military[1], 10), parseInt(military[2], 10), 0, 0);
  } else if (bareHour) {
    let h = parseInt(bareHour[1], 10);
    if (h < 8) h += 12;
    d.setHours(h, 0, 0, 0);
  } else if (base) {
    d.setHours(9, 0, 0, 0);
  }

  if (!base && d.getTime() < now.getTime() - HOUR) d.setDate(d.getDate() + 1);
  return d;
}

export function extractPriority(text: string): Priority {
  const t = text.toLowerCase();
  if (/urgent|critical|asap|immediately/.test(t)) return "urgent";
  if (/high priority|important|top priority/.test(t)) return "high";
  if (/low priority|whenever|someday/.test(t)) return "low";
  return "medium";
}

function cleanTitle(text: string) {
  return text
    .replace(/^(please\s+)?(can you\s+|could you\s+)?/i, "")
    .replace(/^(remind me to|remind me|set a reminder to|set a reminder|create a task to|create a task|add a task to|add a task|add|create|make)\s+/i, "")
    .replace(/\b(today|tomorrow|tonight|day after tomorrow|next (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/gi, "")
    .replace(/\b(in \d+ (minutes|hours|days|weeks))\b/gi, "")
    .replace(/\b(at\s+\d{1,2}(:\d{2})?\s*(am|pm)?)\b/gi, "")
    .replace(/\b(on\s+\d{1,2}(st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december))\b/gi, "")
    .replace(/\b(high priority|low priority|urgent|important)\b/gi, "")
    .replace(/^(?:please\s+)?(?:create|add|make|new)\s+(?:a\s+)?task\s+to\s+/i, "")
    .replace(/^(?:a\s+)?task\s+to\s+/i, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s,.]+$/, "")
    .trim();
}

function extractEmailRecipient(text: string) {
  const named = text.match(/\b(?:to|for)\s+(?:my\s+)?([a-z]+(?:\s+[a-z]+)?)\s*(?:about|requesting|asking|regarding|for feedback)?/i);
  const target = text.match(/\b(?:to|for)\s+my\s+([a-z\s]+?)(?:\s+(?:about|requesting|asking|regarding|for)\b|$)/i);
  const who = (target?.[1] || named?.[1] || "recipient").trim();
  return who.charAt(0).toUpperCase() + who.slice(1);
}

function summarize(text: string, maxSentences = 3) {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 12);
  const scored = sentences.map((s, i) => ({
    s,
    score:
      (/(deadline|submit|confirm|required|important|open|close|need|please)/i.test(s) ? 3 : 0) +
      (i < 2 ? 2 : 0) +
      Math.min(2, s.length / 90),
  }));
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .map((x) => x.s.trim())
    .join(" ");
}


export type Effect =
  | { type: "task"; payload: { title: string; dueAt: string | null; priority: Priority; category: string } }
  | { type: "reminder"; payload: { title: string; dueAt: string; channel: "in_app" | "email" } }
  | { type: "meeting"; payload: { title: string; startAt: string; endAt: string; attendees: string[] } }
  | { type: "draft"; payload: { subject: string; body: string; to: string } }
  | { type: "automation"; payload: { automationId: string; name: string } };

export interface AssistantContext {
  ws: Workspace;
}

const SUGGESTIONS = [
  "Remind me to call my mentor tomorrow at 5 PM",
  "Schedule a meeting with my team tomorrow at 10 AM",
  "Show me all my pending tasks",
  "Prepare my schedule for tomorrow",
  "Summarize my important emails",
  "Draft an email to my mentor requesting feedback",
];

export function suggestCommands(): string[] {
  return SUGGESTIONS;
}

export async function getAssistantEngine(): Promise<"gemini" | "simulated"> {
  if (process.env.NEXT_PUBLIC_STATIC_DEMO === "true") return "simulated";

  try {
    const response = await fetch("/api/ai", { method: "GET", cache: "no-store" });
    if (!response.ok) return "simulated";
    const data = await response.json();
    return data.engine === "gemini" ? "gemini" : "simulated";
  } catch (error) {
    console.error("Unable to read the Axion AI engine status:", error);
    return "simulated";
  }
}

export async function requestAssistant(
  input: string,
  ctx: AssistantContext,
  pendingConfirm?: { tool: string; args: Record<string, unknown>; label: string },
): Promise<AssistantResult> {
  if (process.env.NEXT_PUBLIC_STATIC_DEMO === "true") {
    if (!pendingConfirm) return { ...respond(input, ctx), engine: "simulated" };

    if (pendingConfirm.tool === "createMeeting") {
      const { title, startAt, endAt, attendees } = pendingConfirm.args;
      if (
        typeof title !== "string" ||
        typeof startAt !== "string" ||
        typeof endAt !== "string" ||
        !Number.isFinite(Date.parse(startAt)) ||
        !Number.isFinite(Date.parse(endAt)) ||
        Date.parse(endAt) <= Date.parse(startAt) ||
        !Array.isArray(attendees) ||
        !attendees.every((attendee): attendee is string => typeof attendee === "string")
      ) {
        return { reply: "That confirmation is no longer valid. Please submit the request again.", toolCalls: [] };
      }

      const payload = { title, startAt, endAt, attendees };
      return {
        reply: `Approved — **${title}** is now on your calendar.`,
        toolCalls: [{ name: "createMeeting", ok: true, summary: `Created “${title}”` }],
        effects: [{ type: "meeting", payload }],
        engine: "simulated",
      };
    }

    if (pendingConfirm.tool === "runAutomation") {
      const { automationId } = pendingConfirm.args;
      const automation = typeof automationId === "string"
        ? ctx.ws.automations.find((item) => item.id === automationId && item.enabled)
        : undefined;
      if (!automation) {
        return { reply: "That automation is no longer enabled, so I did not run it.", toolCalls: [] };
      }
      return {
        reply: `Approved — **${automation.name}** ran successfully.`,
        toolCalls: [{ name: "runAutomation", ok: true, summary: `${automation.name} executed` }],
        effects: [{ type: "automation", payload: { automationId: automation.id, name: automation.name } }],
        engine: "simulated",
      };
    }

    return { reply: "That confirmation is no longer valid. Please submit the request again.", toolCalls: [] };
  }

  try {
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input, context: ctx.ws, pendingConfirm }),
    });
    if (!response.ok) throw new Error(`AI request failed (${response.status}).`);
    const result = (await response.json()) as AssistantResult;
    if (typeof result.reply !== "string" || !Array.isArray(result.toolCalls)) {
      throw new Error("AI endpoint returned an invalid response.");
    }
    return result;
  } catch (error) {
    console.error("Unable to reach the Axion AI endpoint:", error);
    const fallback = respond(input, ctx);
    return {
      ...fallback,
      engine: "simulated",
      reply: `The AI service is unavailable, so I used the local demo assistant instead.\n\n${fallback.reply}`,
    };
  }
}

export function respond(input: string, ctx: AssistantContext, opts?: { confirmed?: boolean }): AssistantResult {
  const text = input.trim();
  const t = text.toLowerCase();
  const { ws } = ctx;
  const toolCalls: ToolCall[] = [];

  const wantsMeeting = /\b(schedule|book|set up|arrange|organi[sz]e|plan)\b.*\b(meeting|call|sync|check-?in|1:1|standup)\b|\bmeeting with\b|\bmeet with\b/.test(t);
  const wantsEmail = /\b(write|draft|compose|prepare)\b.*\b(email|mail|reply)\b|\bemail to\b/.test(t);
  const wantsReminder = /\bremind\b|\breminder\b/.test(t);
  const wantsTask = /\b(add|create|make|new)\b.*\btask\b|\btask to\b|\badd to my (list|todo)\b/.test(t);
  const wantsSummary = /\bsummari[sz]e\b|\bsummary\b|\bshorten\b/.test(t);
  const wantsPlan = /\b(daily plan|plan my day|my schedule|schedule for (today|tomorrow)|briefing|agenda for today|what('| i)s on)\b/.test(t);
  const wantsSearch = /\b(find|search|look up|show)\b.*\b(note|notes|memory|memories)\b|\bwhat do you (remember|know)\b|\bmy notes\b/.test(t);
  const wantsReport = /\breport\b|\bproductivity\b|\bhow am i doing\b|\bstats\b/.test(t);
  const wantsAutomation = /\b(run|trigger|execute|fire)\b.*\bautomation\b|\bautomation\b/.test(t);
  const wantsPending = /\bpending\b|\bopen tasks\b|\bwhat.*(left|left to do)\b|\bmy tasks\b/.test(t);

  if (wantsMeeting) {
    const start = extractDateTime(text) ?? new Date(Date.now() + 86400000);
    const end = new Date(start.getTime() + 30 * 60000);
    const withMatch = text.match(/\bmeeting with\s+(.+)$/i) ?? text.match(/\bmeet with\s+(.+)$/i);
    let title = "Team meeting";
    if (withMatch) {
      const who = withMatch[1]
        .replace(/\b(today|tomorrow|tonight|next (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/gi, "")
        .replace(/\bat\s+\d{1,2}(:\d{2})?\s*(am|pm)?/gi, "")
        .replace(/[.\s]+$/, "")
        .trim();
      if (who) title = `Meeting with ${who}`;
    } else {
      const cleaned = cleanTitle(text.replace(/\b(schedule|book|set up|arrange|organi[sz]e|plan)\b/gi, ""));
      if (cleaned && cleaned.toLowerCase() !== "a meeting" && cleaned.toLowerCase() !== "meeting") title = cleaned;
    }
    const attendees = /team/.test(t)
      ? ["Soumyadip Ghara", "Ayan Mula", "Sourav Chakraborty"]
      : /mentor/.test(t)
        ? ["Mentor — Keploy"]
        : ["Team"];
    const payload = { title, startAt: start.toISOString(), endAt: end.toISOString(), attendees };

    if (!opts?.confirmed) {
      return {
        reply: `I can put **${title}** on the calendar for ${fmtDate(start.toISOString(), { weekday: "long" })}, ${fmtTime(start.toISOString())} – ${fmtTime(end.toISOString())} with ${attendees.join(", ")}.\n\nScheduling a meeting invites other people, so I need your confirmation before I create it.`,
        toolCalls: [],
        pendingConfirm: { tool: "createMeeting", label: "Create meeting", args: payload },
      };
    }
    toolCalls.push({ name: "createMeeting", ok: true, summary: `Created “${title}”` });
    return {
      reply: `Done — **${title}** is on your calendar for ${fmtDate(payload.startAt, { weekday: "long" })}, ${fmtTime(payload.startAt)} to ${fmtTime(payload.endAt)}.\n\nI added it to the calendar and the meetings list. Want me to create a preparation task as well?`,
      toolCalls,
      effects: [{ type: "meeting", payload }],
      suggestions: ["Create a preparation task for it", "Prepare my schedule for tomorrow"],
    };
  }

  if (wantsEmail) {
    const who = extractEmailRecipient(text);
    const about = text.match(/\b(?:about|requesting|asking for|regarding|for)\s+(.+)$/i)?.[1] ?? "a quick update";
    const subject = about.charAt(0).toUpperCase() + about.slice(1).replace(/\.$/, "");
    const body = `Dear ${who},\n\nI hope you are doing well. I am writing regarding ${about.replace(/^(a|an|the)\s+/i, "")}.\n\nI would be grateful for your guidance on this. I am available for a short call at your convenience, and I have shared the current draft for context.\n\nThank you for your time.\n\nWarm regards,\n${ws.profile.name}`;
    toolCalls.push({ name: "draftEmail", ok: true, summary: `Drafted “${subject}”` });
    return {
      reply: `I drafted an email to **${who}** about “${subject}”.\n\n> ${body.split("\n").slice(2, 3).join(" ")}\n\nIt is saved in your Emails section as a draft. I will never send it without you explicitly confirming — open the draft to review and edit it first.`,
      toolCalls,
      effects: [{ type: "draft", payload: { subject, body, to: who } }],
      suggestions: ["Show me my pending tasks", "Summarize my important emails"],
    };
  }

  if (wantsReminder) {
    const when = extractDateTime(text);
    const title = cleanTitle(text) || "Follow up";
    if (!when) {
      return {
        reply: `I can set that reminder — I just need a time. Try something like “Remind me to ${title.toLowerCase()} tomorrow at 5 PM”.`,
        toolCalls: [],
        suggestions: [`Remind me to ${title.toLowerCase()} tomorrow at 5 PM`],
      };
    }
    toolCalls.push({ name: "createReminder", ok: true, summary: `Reminder set for ${fmtTime(when.toISOString())}` });
    return {
      reply: `Reminder created: **${title}** on ${fmtDate(when.toISOString(), { weekday: "long" })}, ${fmtTime(when.toISOString())}.\n\nIt is saved in your Reminders list and will show up in your in-app notifications.`,
      toolCalls,
      effects: [{ type: "reminder", payload: { title, dueAt: when.toISOString(), channel: "in_app" } }],
      suggestions: ["Show me all my pending tasks", "Prepare my schedule for tomorrow"],
    };
  }

  if (wantsTask) {
    const when = extractDateTime(text);
    const title = cleanTitle(text) || "New task";
    const priority = extractPriority(text);
    toolCalls.push({ name: "createTask", ok: true, summary: `Created “${title}”` });
    return {
      reply: `Added **${title}** to your tasks with ${priority} priority${when ? `, due ${fmtDate(when.toISOString())} at ${fmtTime(when.toISOString())}` : " and no due date yet"}.\n\nYou will find it at the top of My Tasks.`,
      toolCalls,
      effects: [{ type: "task", payload: { title, dueAt: when?.toISOString() ?? null, priority, category: "Assistant" } }],
      suggestions: ["Show me all my pending tasks", "Prepare my schedule for tomorrow"],
    };
  }

  if (wantsSummary) {
    const important = ws.emails.filter((e) => e.important);
    if (/email/.test(t) && important.length) {
      const lines = important
        .slice(0, 3)
        .map((e) => `**${e.fromName}** — ${e.subject}\n${summarize(e.body, 2)}`)
        .join("\n\n");
      toolCalls.push({ name: "summarizeText", ok: true, summary: `Summarized ${important.length} important emails` });
      return {
        reply: `Here is the short version of your ${important.length} important emails:\n\n${lines}\n\nThe mentor check-in email is the one that needs action today.`,
        toolCalls,
        suggestions: ["Draft a reply to my mentor", "Prepare my schedule for tomorrow"],
      };
    }
    const body = text.replace(/summari[sz]e|summary|please|this|the/gi, "").trim();
    return {
      reply:
        body.length > 40
          ? `Here is a two-line summary:\n\n${summarize(body, 2)}`
          : `Send me the text (or open an email and tap Summarize) and I will condense it to the key points.`,
      toolCalls: [],
    };
  }

  if (wantsPlan) {
    const today = new Date();
    const isTomorrow = /tomorrow/.test(t);
    const day = new Date(today);
    if (isTomorrow) day.setDate(day.getDate() + 1);
    const sameDay = (iso: string) => new Date(iso).toDateString() === day.toDateString();

    const meetings = ws.meetings.filter((m) => sameDay(m.startAt)).sort((a, b) => a.startAt.localeCompare(b.startAt));
    const dueTasks = ws.tasks.filter((x) => x.status !== "done" && x.dueAt && sameDay(x.dueAt));
    const overdue = ws.tasks.filter((x) => x.status !== "done" && x.dueAt && new Date(x.dueAt) < new Date() && !sameDay(x.dueAt));
    const reminders = ws.reminders.filter((r) => !r.dismissed && sameDay(r.dueAt));

    const lines: string[] = [];
    lines.push(
      `**${isTomorrow ? "Tomorrow" : "Today"}, ${fmtDate(day.toISOString(), { weekday: "long" })}** — ${meetings.length} meeting${meetings.length === 1 ? "" : "s"}, ${dueTasks.length} task${dueTasks.length === 1 ? "" : "s"} due, ${reminders.length} reminder${reminders.length === 1 ? "" : "s"}.`,
    );
    if (meetings.length) lines.push(`\n**Meetings**\n${meetings.map((m) => `• ${fmtTime(m.startAt)} — ${m.title}`).join("\n")}`);
    if (dueTasks.length) lines.push(`\n**Due**\n${dueTasks.map((x) => `• ${x.title} (${x.priority})`).join("\n")}`);
    if (overdue.length) lines.push(`\n**Overdue**\n${overdue.map((x) => `• ${x.title}`).join("\n")}`);
    if (reminders.length) lines.push(`\n**Reminders**\n${reminders.map((r) => `• ${fmtTime(r.dueAt)} — ${r.title}`).join("\n")}`);
    if (!meetings.length && !dueTasks.length && !reminders.length)
      lines.push(`\nNothing is booked. That is a good day for deep work on your top priority.`);

    toolCalls.push({ name: "generateDailyPlan", ok: true, summary: `Built the ${isTomorrow ? "tomorrow" : "today"} plan` });
    return {
      reply: lines.join("\n"),
      toolCalls,
      suggestions: ["Block deep work this morning", "Show me all my pending tasks"],
    };
  }

  if (wantsSearch) {
    const q = text.replace(/.*(note|notes|memory|memories|remember|know)\s*/i, "").trim();
    const term = q.length > 2 ? q : "";
    const notes = ws.notes.filter(
      (n) => !term || (n.title + " " + n.body + " " + n.tags.join(" ")).toLowerCase().includes(term.toLowerCase()),
    );
    const mems = ws.memories.filter((m) => !term || (m.key + " " + m.value).toLowerCase().includes(term.toLowerCase()));
    const parts: string[] = [];
    if (notes.length) parts.push(`**Notes**\n${notes.slice(0, 3).map((n) => `• ${n.title} — ${n.body.slice(0, 90)}…`).join("\n")}`);
    if (mems.length) parts.push(`**What I remember**\n${mems.slice(0, 4).map((m) => `• ${m.key}: ${m.value}`).join("\n")}`);
    toolCalls.push({ name: "searchNotes", ok: true, summary: `Found ${notes.length} notes, ${mems.length} memories` });
    return {
      reply: parts.length ? parts.join("\n\n") : `I could not find anything matching that. Your notes and memories are both empty for this search.`,
      toolCalls,
      suggestions: ["What do you remember about my working hours?", "Show me all my pending tasks"],
    };
  }

  if (wantsReport) {
    const open = ws.tasks.filter((x) => x.status !== "done");
    const done = ws.tasks.filter((x) => x.status === "done");
    const overdue = open.filter((x) => x.dueAt && new Date(x.dueAt) < new Date());
    const score = ws.tasks.length ? Math.min(100, Math.round((done.length / ws.tasks.length) * 70 + Math.max(0, 30 - overdue.length * 6))) : 0;
    toolCalls.push({ name: "generateReport", ok: true, summary: "Productivity report generated" });
    return {
      reply: `**Your week so far**\n\n• Completed: ${done.length} of ${ws.tasks.length} tasks\n• Still open: ${open.length}\n• Overdue: ${overdue.length}\n• Meetings this week: ${ws.meetings.length}\n• Productivity score: **${score}/100**\n\n${overdue.length ? `The overdue items are hurting the score most. Clear “${overdue[0].title}” first — it is the cheapest win.` : "Nothing is overdue, which is why the score holds up. Keep the urgent task on today's list."}`,
      toolCalls,
    };
  }

  if (wantsAutomation) {
    const enabled = ws.automations.filter((a) => a.enabled);
    const target = enabled.find((a) => t.includes(a.name.toLowerCase().split(" ")[0])) ?? enabled[0];
    if (!target) {
      return { reply: "No automations are enabled right now. Turn one on in the Automations section and I can run it.", toolCalls: [] };
    }
    if (!opts?.confirmed) {
      return {
        reply: `I can run **${target.name}** now. It will ${target.steps.filter((s) => s.type === "action").map((s) => s.label.toLowerCase()).join(", then ")}.\n\nRunning a workflow changes your data, so confirm and I will fire it.`,
        toolCalls: [],
        pendingConfirm: { tool: "runAutomation", label: `Run ${target.name}`, args: { automationId: target.id, name: target.name } },
      };
    }
    toolCalls.push({ name: "runAutomation", ok: true, summary: `${target.name} executed` });
    return {
      reply: `**${target.name}** ran successfully. ${target.steps.filter((s) => s.type === "action").map((s) => s.label).join(" → ")}.\n\nThe run is logged in Automations → Execution history.`,
      toolCalls,
      effects: [{ type: "automation", payload: { automationId: target.id, name: target.name } }],
    };
  }

  if (wantsPending) {
    const open = ws.tasks.filter((x) => x.status !== "done").sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9"));
    if (!open.length) return { reply: "You have no pending tasks. Everything on your list is done.", toolCalls: [] };
    toolCalls.push({ name: "listTasks", ok: true, summary: `Listed ${open.length} open tasks` });
    return {
      reply: `You have **${open.length} pending task${open.length === 1 ? "" : "s"}**:\n\n${open
        .map((x) => `• ${x.title} — ${x.priority}${x.dueAt ? `, due ${fmtDate(x.dueAt)} ${fmtTime(x.dueAt)}` : ""}`)
        .join("\n")}`,
      toolCalls,
    };
  }

  return {
    reply: `I can schedule meetings, create tasks, set reminders, draft emails, summarize emails and notes, build your daily plan, run automations, and report on your week.\n\nTry one of these, or say it in your own words.`,
    toolCalls: [],
    suggestions: SUGGESTIONS.slice(0, 4),
  };
}
