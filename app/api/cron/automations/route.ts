import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const WINDOW_MS = 60 * 60 * 1000;
const MEETING_WINDOW_MS = 48 * WINDOW_MS;

type JsonRecord = Record<string, unknown>;
type AxionClient = SupabaseClient<any, any, any>;

interface AutomationRow {
  id: string;
  user_id: string;
  name: string;
  enabled: boolean;
  runs: number;
  last_run_at: string | null;
}

interface TaskRow {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
}

interface MeetingRow {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
}

interface EmailRow {
  id: string;
  subject: string;
  body: string;
  important: boolean;
  received_at: string;
}

interface StepRow {
  automation_id: string;
  type: string;
  label: string;
  position: number;
}

interface ExecutionResult {
  id: string;
  automationId: string;
  ranAt: string;
  durationMs: number;
  status: "success" | "failed";
  message: string;
  runs: number;
}

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function matchesSecret(candidate: string, expected: string) {
  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);
  return candidateBuffer.length === expectedBuffer.length && timingSafeEqual(candidateBuffer, expectedBuffer);
}

function bearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
}

function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey) throw new Error("Supabase URL and anon key are required for automation execution.");
  return { url, anonKey, serviceRoleKey };
}

async function authenticatedUserId(token: string, url: string, anonKey: string) {
  if (!token) return null;
  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

function localDateKey(value: Date, timezone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

function localHour(value: Date, timezone: string) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" }).format(value));
}

function buildBriefing(tasks: TaskRow[], meetings: MeetingRow[], now: Date) {
  const overdue = tasks.filter((task) =>
    task.status !== "done" && task.due_at && Date.parse(task.due_at) < now.getTime(),
  );
  const upcoming = meetings
    .filter((meeting) => Date.parse(meeting.start_at) >= now.getTime() && Date.parse(meeting.start_at) <= now.getTime() + MEETING_WINDOW_MS)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));

  const parts = [
    `${overdue.length} overdue task${overdue.length === 1 ? "" : "s"}`,
    `${upcoming.length} meeting${upcoming.length === 1 ? "" : "s"} in the next 48 hours`,
  ];
  if (overdue.length) parts.push(`First overdue: ${overdue[0].title}`);
  if (upcoming.length) parts.push(`Next meeting: ${upcoming[0].title} at ${new Date(upcoming[0].start_at).toISOString()}`);
  return { overdue, upcoming, summary: `Daily briefing — ${parts.join("; ")}.` };
}

function automationMatches(
  automation: AutomationRow,
  steps: StepRow[],
  tasks: TaskRow[],
  meetings: MeetingRow[],
  emails: EmailRow[],
  timezone: string,
  now: Date,
  force: boolean,
) {
  const trigger = steps.find((step) => step.type === "trigger")?.label.toLowerCase() ?? "";
  const condition = steps.find((step) => step.type === "condition")?.label.toLowerCase() ?? "always run";
  const lastRun = automation.last_run_at ? new Date(automation.last_run_at) : null;
  const briefing = buildBriefing(tasks, meetings, now);
  const hasRecentEmail = emails.some((email) =>
    email.important && Date.parse(email.received_at) <= now.getTime() && Date.parse(email.received_at) >= now.getTime() - WINDOW_MS,
  );

  if (force) return { matches: true, reason: "Manual run requested.", ...briefing };
  if (!automation.enabled) return { matches: false, reason: "Automation is disabled.", ...briefing };

  let triggerMatches = false;
  if (trigger.includes("overdue")) {
    triggerMatches = briefing.overdue.length > 0;
  } else if (trigger.includes("meeting") && trigger.includes("scheduled")) {
    triggerMatches = briefing.upcoming.length > 0;
  } else if (trigger.includes("meeting") && trigger.includes("ends")) {
    triggerMatches = meetings.some((meeting) =>
      Date.parse(meeting.end_at) <= now.getTime() && Date.parse(meeting.end_at) >= now.getTime() - WINDOW_MS,
    );
  } else if (trigger.includes("important email")) {
    triggerMatches = hasRecentEmail;
  } else if (trigger.includes("every day")) {
    const hourMatch = trigger.match(/\bat\s+(\d{1,2})(?::\d{2})?\s*(am|pm)?/);
    let targetHour = 8;
    if (hourMatch) {
      targetHour = Number(hourMatch[1]) % 12;
      if (hourMatch[2] === "pm") targetHour += 12;
    }
    triggerMatches = localHour(now, timezone) === targetHour &&
      (!lastRun || localDateKey(lastRun, timezone) !== localDateKey(now, timezone));
  } else {
    triggerMatches = false;
  }

  if (!triggerMatches) return { matches: false, reason: "Trigger conditions were not met.", ...briefing };

  if (condition.includes("priority is high") || condition.includes("priority is urgent")) {
    const matchingOverdue = briefing.overdue.filter((task) => task.priority === "high" || task.priority === "urgent");
    if (!matchingOverdue.length) return { matches: false, reason: "No overdue high-priority tasks matched.", ...briefing };
    briefing.overdue.splice(0, briefing.overdue.length, ...matchingOverdue);
  } else if (condition.includes("meeting starts in the next 48 hours") && !briefing.upcoming.length) {
    return { matches: false, reason: "No meeting starts in the next 48 hours.", ...briefing };
  } else if (condition.includes("sender is marked important") && !hasRecentEmail) {
    return { matches: false, reason: "No recent important email matched.", ...briefing };
  }

  return { matches: true, reason: "Trigger and condition matched.", ...briefing };
}

async function executeAction(
  db: AxionClient,
  automation: AutomationRow,
  userId: string,
  steps: StepRow[],
  tasks: TaskRow[],
  meetings: MeetingRow[],
  emails: EmailRow[],
  now: Date,
) {
  const action = steps.find((step) => step.type === "action")?.label.toLowerCase() ?? "";
  const { overdue, upcoming, summary } = buildBriefing(tasks, meetings, now);

  if (action.includes("preparation task")) {
    const meeting = upcoming[0];
    if (!meeting) return `No upcoming meeting was found; ${summary}`;
    const title = `Prepare for ${meeting.title}`;
    const { error } = await db.from("tasks").insert({
      user_id: userId,
      title,
      description: `Created by the ${automation.name} automation.`,
      status: "todo",
      priority: "medium",
      due_at: meeting.start_at,
      category: "Meetings",
    });
    if (error) throw error;
    return `Created "${title}". ${summary}`;
  }

  if (action.includes("reminder 30 minutes")) {
    const meeting = upcoming[0];
    if (!meeting) return `No upcoming meeting was found; ${summary}`;
    const dueAt = new Date(Date.parse(meeting.start_at) - 30 * 60 * 1000);
    if (dueAt.getTime() <= now.getTime()) return `The next meeting is less than 30 minutes away; no reminder was added. ${summary}`;
    const title = `Meeting reminder: ${meeting.title}`;
    const { error } = await db.from("reminders").insert({
      user_id: userId,
      title,
      due_at: dueAt.toISOString(),
      channel: "in_app",
    });
    if (error) throw error;
    return `Scheduled "${title}" for 30 minutes before the meeting. ${summary}`;
  }

  if (action.includes("summarize the email")) {
    const email = emails.filter((item) => item.important).sort((a, b) => b.received_at.localeCompare(a.received_at))[0];
    if (!email) return `No important email is available to summarize. ${summary}`;
    const sentences = email.body.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 2);
    const body = sentences.join(" ") || "No message content was available.";
    const { error } = await db.from("notifications").insert({
      user_id: userId,
      title: `Email summary: ${email.subject}`,
      body,
      kind: "email",
    });
    if (error) throw error;
    return `Summarized "${email.subject}" in an in-app notification.`;
  }

  if (action.includes("notify me")) {
    const { error } = await db.from("notifications").insert({
      user_id: userId,
      title: automation.name,
      body: summary,
      kind: "automation",
    });
    if (error) throw error;
    return `Posted an in-app notification. ${summary}`;
  }

  if (action.includes("generate today's schedule") || action.includes("generate today")) {
    const { error } = await db.from("notifications").insert({
      user_id: userId,
      title: "Daily briefing",
      body: summary,
      kind: "automation",
    });
    if (error) throw error;
    return summary;
  }

  if (action.includes("suggest a new deadline")) {
    const detail = overdue.length
      ? `Review a new deadline for "${overdue[0].title}". ${summary}`
      : `No overdue task needs a new deadline. ${summary}`;
    const { error } = await db.from("notifications").insert({
      user_id: userId,
      title: "Overdue task review",
      body: detail,
      kind: "automation",
    });
    if (error) throw error;
    return detail;
  }

  return `Automation checked overdue tasks and upcoming meetings. ${summary}`;
}

async function runForWorkspace(
  db: AxionClient,
  userId: string,
  selectedAutomationId?: string,
): Promise<ExecutionResult[]> {
  const now = new Date();
  let automationQuery = db.from("automations").select("id,user_id,name,enabled,runs,last_run_at").eq("user_id", userId);
  if (selectedAutomationId) automationQuery = automationQuery.eq("id", selectedAutomationId);
  else automationQuery = automationQuery.eq("enabled", true);
  const [automationResult, taskResult, meetingResult, emailResult, profileResult] = await Promise.all([
    automationQuery,
    db.from("tasks").select("id,title,status,priority,due_at").eq("user_id", userId),
    db.from("meetings").select("id,title,start_at,end_at").eq("user_id", userId),
    db.from("emails").select("id,subject,body,important,received_at").eq("user_id", userId).eq("important", true),
    db.from("user_profiles").select("timezone").eq("user_id", userId).maybeSingle(),
  ]);
  for (const result of [automationResult, taskResult, meetingResult, emailResult, profileResult]) {
    if (result.error) throw result.error;
  }

  const automations = (automationResult.data ?? []) as AutomationRow[];
  const tasks = (taskResult.data ?? []) as TaskRow[];
  const meetings = (meetingResult.data ?? []) as MeetingRow[];
  const emails = (emailResult.data ?? []) as EmailRow[];
  const timezone = typeof profileResult.data?.timezone === "string" ? profileResult.data.timezone : "Asia/Kolkata";
  const ids = automations.map((automation) => automation.id);
  const stepResult = ids.length
    ? await db.from("automation_steps").select("automation_id,type,label,position").in("automation_id", ids).order("position")
    : { data: [], error: null };
  if (stepResult.error) throw stepResult.error;
  const steps = (stepResult.data ?? []) as StepRow[];

  const results: ExecutionResult[] = [];
  for (const automation of automations) {
    const startedAt = performance.now();
    const automationSteps = steps.filter((step) => step.automation_id === automation.id);
    const forced = Boolean(selectedAutomationId);
    let status: ExecutionResult["status"] = "success";
    let message: string;
    try {
      const evaluated = automationMatches(automation, automationSteps, tasks, meetings, emails, timezone, now, forced);
      if (!automation.enabled) {
        status = "failed";
        message = "This workflow is paused. Enable it before running.";
      } else if (!evaluated.matches) {
        if (forced) {
          status = "failed";
          message = evaluated.reason;
        } else {
          continue;
        }
      } else {
        message = await executeAction(db, automation, userId, automationSteps, tasks, meetings, emails, now);
      }
    } catch (error) {
      status = "failed";
      message = error instanceof Error ? error.message : "The automation action failed.";
      console.error(`Automation "${automation.name}" failed:`, error);
    }

    const durationMs = Math.max(0, Math.round(performance.now() - startedAt));
    const ranAt = new Date().toISOString();
    const executionInsert = await db.from("automation_executions").insert({
      automation_id: automation.id,
      user_id: userId,
      status,
      message,
      ran_at: ranAt,
      duration_ms: durationMs,
    }).select("id").single();
    if (executionInsert.error) throw executionInsert.error;

    const runs = automation.runs + 1;
    const automationUpdate = await db.from("automations")
      .update({ runs, last_run_at: ranAt })
      .eq("id", automation.id)
      .eq("user_id", userId);
    if (automationUpdate.error) throw automationUpdate.error;

    results.push({
      id: executionInsert.data.id,
      automationId: automation.id,
      ranAt,
      durationMs,
      status,
      message,
      runs,
    });
  }
  return results;
}

async function handleRequest(request: NextRequest, allowUserAuth: boolean) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const token = bearerToken(request);
  const isCron = Boolean(cronSecret && token && matchesSecret(token, cronSecret));

  if (!isCron && !allowUserAuth) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isCron && !token) {
    return NextResponse.json({ error: "A valid Supabase session is required." }, { status: 401 });
  }
  const config = supabaseConfig();

  let db: AxionClient;
  let targetUserId: string | null = null;
  if (isCron) {
    if (!config.serviceRoleKey) {
      return NextResponse.json({ error: "Server automation persistence is not configured." }, { status: 503 });
    }
    db = createClient(config.url, config.serviceRoleKey, {
      db: { schema: "a3" },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } else {
    const authUserId = await authenticatedUserId(token, config.url, config.anonKey);
    if (!authUserId) return NextResponse.json({ error: "A valid Supabase session is required." }, { status: 401 });
    if (!config.serviceRoleKey) {
      db = createClient(config.url, config.anonKey, {
        db: { schema: "a3" },
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
    } else {
      db = createClient(config.url, config.serviceRoleKey, {
        db: { schema: "a3" },
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    const owner = await db.from("users").select("id").eq("auth_uid", authUserId).maybeSingle();
    if (owner.error) throw owner.error;
    targetUserId = typeof owner.data?.id === "string" ? owner.data.id : null;
    if (!targetUserId) return NextResponse.json({ error: "No Axion workspace is linked to this account." }, { status: 404 });
  }

  if (isCron) {
    const automations = await db.from("automations").select("user_id").eq("enabled", true);
    if (automations.error) throw automations.error;
    const userIds = [...new Set((automations.data ?? []).map((row) => row.user_id).filter((id): id is string => typeof id === "string"))];
    const executions: ExecutionResult[] = [];
    for (const userId of userIds) executions.push(...await runForWorkspace(db, userId));
    return NextResponse.json({ ok: true, count: executions.length, executions });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body) || (body.automationId !== undefined && typeof body.automationId !== "string")) {
    return NextResponse.json({ error: "Provide a valid automationId." }, { status: 400 });
  }
  const automationId = typeof body.automationId === "string" ? body.automationId : undefined;
  const executions = await runForWorkspace(db, targetUserId!, automationId);
  return NextResponse.json({ ok: true, count: executions.length, executions });
}

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  try {
    return await handleRequest(request, false);
  } catch (error) {
    console.error("Scheduled Axion automation run failed:", error);
    return NextResponse.json({ error: "Scheduled automation run failed." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    return await handleRequest(request, true);
  } catch (error) {
    console.error("Axion automation run failed:", error);
    return NextResponse.json({ error: "Automation run failed." }, { status: 500 });
  }
}
