"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { buildSeed } from "./seed";
import type {
  ActivityLog,
  Automation,
  AutomationExecution,
  CalendarEvent,
  ChatMessage,
  Email,
  Meeting,
  Memory,
  Note,
  Profile,
  Reminder,
  Subtask,
  Task,
  Workspace,
} from "./types";
import { uid } from "./utils";
import { DEMO_ACCOUNT, LEGACY_DEMO_ACCOUNT } from "./demo";
import { useAuth } from "./auth";
import { getSupabaseBrowser } from "./supabase";

const KEY = "a3.workspace.v2";

type NewTask = Partial<Task> & { title: string };
type NewMeeting = Partial<Meeting> & { title: string; startAt: string; endAt: string };
type NewReminder = Partial<Reminder> & { title: string; dueAt: string };

interface Ctx {
  ws: Workspace;
  ready: boolean;
  persistenceError: string | null;
  log: (actor: ActivityLog["actor"], action: string, detail?: string) => void;
  addTask: (t: NewTask) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subId: string) => void;
  addMeeting: (m: NewMeeting) => Meeting;
  updateMeeting: (id: string, patch: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  addEvent: (e: Omit<CalendarEvent, "id">) => void;
  deleteEvent: (id: string) => void;
  addReminder: (r: NewReminder) => Reminder;
  dismissReminder: (id: string) => void;
  snoozeReminder: (id: string, minutes: number) => void;
  deleteReminder: (id: string) => void;
  markEmailRead: (id: string) => void;
  toggleImportant: (id: string) => void;
  deleteEmail: (id: string) => void;
  addDraft: (d: { subject: string; body: string; to: string }) => Email;
  addNote: (n: { title: string; body: string; tags?: string[] }) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addMemory: (m: Omit<Memory, "id" | "createdAt" | "approved">) => void;
  updateMemory: (id: string, patch: Partial<Memory>) => void;
  deleteMemory: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  toggleAutomation: (id: string) => void;
  addAutomation: (a: { name: string; description?: string; steps: Automation["steps"] }) => Automation;
  deleteAutomation: (id: string) => void;
  recordExecution: (e: Omit<AutomationExecution, "id" | "ranAt">) => void;
  recordRemoteExecution: (execution: AutomationExecution, runs: number) => void;
  addMessage: (m: Omit<ChatMessage, "id" | "at">) => ChatMessage;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  clearChat: () => void;
  resetDemo: () => void;
}

const WorkspaceContext = createContext<Ctx | null>(null);

type DbRow = Record<string, unknown>;

function dbString(row: DbRow, key: string, fallback = "") {
  const value = row[key];
  return typeof value === "string" ? value : fallback;
}

function dbNullableString(row: DbRow, key: string) {
  const value = row[key];
  return typeof value === "string" ? value : null;
}

function dbBoolean(row: DbRow, key: string, fallback = false) {
  const value = row[key];
  return typeof value === "boolean" ? value : fallback;
}

function dbNumber(row: DbRow, key: string, fallback = 0) {
  const value = row[key];
  return typeof value === "number" ? value : fallback;
}

function dbJsonArray<T>(row: DbRow, key: string): T[] {
  const value = row[key];
  return Array.isArray(value) ? (value as T[]) : [];
}

function dbObject(row: DbRow, key: string): Record<string, string> | undefined {
  const value = row[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

function workspaceId(prefix: string, supabaseMode: boolean) {
  return supabaseMode ? crypto.randomUUID() : uid(prefix);
}

function emptyWorkspace(name: string, email: string): Workspace {
  const seed = buildSeed();
  return {
    profile: { ...seed.profile, name, email, onboarded: false },
    tasks: [],
    meetings: [],
    events: [],
    reminders: [],
    emails: [],
    notes: [],
    memories: [],
    automations: [],
    executions: [],
    activity: [],
    messages: [],
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [ws, setWs] = useState<Workspace>(() => buildSeed());
  const [ready, setReady] = useState(false);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const hydrated = useRef(false);
  const ownerId = useRef<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setReady(false);
    hydrated.current = false;

    const loadSupabaseWorkspace = async () => {
      const supabase = getSupabaseBrowser();
      if (!supabase || !user || user.mode !== "supabase") return false;
      ownerId.current = null;

      try {
        const db = supabase.schema("a3");
        const { data: account, error: accountError } = await db
          .from("users")
          .upsert({ auth_uid: user.id, email: user.email }, { onConflict: "auth_uid" })
          .select("id")
          .single();
        if (accountError) throw new Error(`Account mapping failed: ${accountError.message}`);
        if (!active) return true;

        const userId = dbString(account as DbRow, "id");
        if (!userId) throw new Error("Supabase account mapping did not return an owner id.");
        ownerId.current = userId;

        const tables = [
          "tasks",
          "subtasks",
          "calendar_events",
          "meetings",
          "reminders",
          "emails",
          "notes",
          "user_memories",
          "automations",
          "automation_steps",
          "automation_executions",
          "activity_logs",
        ] as const;
        const [profileResult, ...tableResults] = await Promise.all([
          db.from("user_profiles").select("*").eq("user_id", userId).maybeSingle(),
          ...tables.map((table) => db.from(table).select("*").eq("user_id", userId)),
        ]);
        if (!active) return true;
        if (profileResult.error) throw new Error(`Profile load failed: ${profileResult.error.message}`);
        const failedTable = tableResults.find((result) => result.error);
        if (failedTable?.error) throw new Error(`Workspace load failed: ${failedTable.error.message}`);

        const rowsByTable = new Map<string, DbRow[]>();
        tables.forEach((table, index) => {
          rowsByTable.set(table, (tableResults[index].data ?? []) as DbRow[]);
        });
        const profile = (profileResult.data ?? {}) as DbRow;
        const taskRows = rowsByTable.get("tasks") ?? [];
        const subtasks = rowsByTable.get("subtasks") ?? [];
        const meetingRows = rowsByTable.get("meetings") ?? [];
        const automationRows = rowsByTable.get("automations") ?? [];

        const loadedWorkspace: Workspace = {
          profile: {
            name: dbString(profile, "full_name", user.name),
            email: user.email,
            timezone: dbString(profile, "timezone", "Asia/Kolkata"),
            workStart: dbString(profile, "work_start", "09:30").slice(0, 5),
            workEnd: dbString(profile, "work_end", "18:30").slice(0, 5),
            memoryEnabled: dbBoolean(profile, "memory_enabled", true),
            onboarded: dbBoolean(profile, "onboarded"),
            notifications: {
              email: dbBoolean(profile, "notify_email", true),
              inApp: dbBoolean(profile, "notify_in_app", true),
              push: dbBoolean(profile, "notify_push"),
            },
          },
          tasks: taskRows.map((row) => ({
            id: dbString(row, "id"),
            title: dbString(row, "title"),
            description: dbNullableString(row, "description") ?? undefined,
            status: dbString(row, "status", "todo") as Task["status"],
            priority: dbString(row, "priority", "medium") as Task["priority"],
            dueAt: dbNullableString(row, "due_at"),
            category: dbString(row, "category", "General"),
            recurring: dbString(row, "recurring", "none") as Task["recurring"],
            createdAt: dbString(row, "created_at"),
            completedAt: dbNullableString(row, "completed_at"),
            subtasks: subtasks
              .filter((subtask) => dbString(subtask, "task_id") === dbString(row, "id"))
              .sort((a, b) => dbNumber(a, "position") - dbNumber(b, "position"))
              .map((subtask) => ({
                id: dbString(subtask, "id"),
                title: dbString(subtask, "title"),
                done: dbBoolean(subtask, "done"),
              })),
          })),
          meetings: meetingRows.map((row) => ({
            id: dbString(row, "id"),
            title: dbString(row, "title"),
            startAt: dbString(row, "start_at"),
            endAt: dbString(row, "end_at"),
            attendees: dbJsonArray<string>(row, "attendees"),
            location: dbNullableString(row, "location") ?? undefined,
            videoLink: dbNullableString(row, "video_link") ?? undefined,
            agenda: dbNullableString(row, "agenda") ?? undefined,
            notes: dbNullableString(row, "notes") ?? undefined,
            summary: dbNullableString(row, "summary") ?? undefined,
            reminderMinutes: dbNumber(row, "reminder_minutes", 15),
            createdAt: dbString(row, "created_at"),
          })),
          events: (rowsByTable.get("calendar_events") ?? []).map((row) => ({
            id: dbString(row, "id"),
            title: dbString(row, "title"),
            startAt: dbString(row, "start_at"),
            endAt: dbString(row, "end_at"),
            kind: dbString(row, "kind", "meeting") as CalendarEvent["kind"],
            meetingId: dbNullableString(row, "meeting_id") ?? undefined,
          })),
          reminders: (rowsByTable.get("reminders") ?? []).map((row) => ({
            id: dbString(row, "id"),
            title: dbString(row, "title"),
            dueAt: dbString(row, "due_at"),
            repeat: dbString(row, "repeat_rule", "none") as Reminder["repeat"],
            channel: dbString(row, "channel", "in_app") as Reminder["channel"],
            dismissed: dbBoolean(row, "dismissed"),
            snoozedUntil: dbNullableString(row, "snoozed_until"),
            linkedTaskId: dbNullableString(row, "linked_task_id") ?? undefined,
            createdAt: dbString(row, "created_at"),
          })),
          emails: (rowsByTable.get("emails") ?? []).map((row) => ({
            id: dbString(row, "id"),
            from: dbString(row, "from_email"),
            fromName: dbString(row, "from_name"),
            subject: dbString(row, "subject"),
            body: dbString(row, "body"),
            receivedAt: dbString(row, "received_at"),
            read: dbBoolean(row, "read"),
            important: dbBoolean(row, "important"),
            category: dbString(row, "category", "other") as Email["category"],
            isDraft: dbBoolean(row, "is_draft"),
          })),
          notes: (rowsByTable.get("notes") ?? []).map((row) => ({
            id: dbString(row, "id"),
            title: dbString(row, "title"),
            body: dbString(row, "body"),
            tags: dbJsonArray<string>(row, "tags"),
            createdAt: dbString(row, "created_at"),
            updatedAt: dbString(row, "updated_at"),
          })),
          memories: (rowsByTable.get("user_memories") ?? []).map((row) => ({
            id: dbString(row, "id"),
            key: dbString(row, "key"),
            value: dbString(row, "value"),
            category: dbString(row, "category", "preference") as Memory["category"],
            approved: dbBoolean(row, "approved", true),
            createdAt: dbString(row, "created_at"),
          })),
          automations: automationRows.map((row) => ({
            id: dbString(row, "id"),
            name: dbString(row, "name"),
            description: dbNullableString(row, "description") ?? undefined,
            enabled: dbBoolean(row, "enabled", true),
            runs: dbNumber(row, "runs"),
            lastRunAt: dbNullableString(row, "last_run_at"),
            createdAt: dbString(row, "created_at"),
            steps: (rowsByTable.get("automation_steps") ?? [])
              .filter((step) => dbString(step, "automation_id") === dbString(row, "id"))
              .sort((a, b) => dbNumber(a, "position") - dbNumber(b, "position"))
              .map((step) => ({
                id: dbString(step, "id"),
                type: dbString(step, "type") as Automation["steps"][number]["type"],
                label: dbString(step, "label"),
                config: dbObject(step, "config"),
              })),
          })),
          executions: (rowsByTable.get("automation_executions") ?? [])
            .map((row) => ({
              id: dbString(row, "id"),
              automationId: dbString(row, "automation_id"),
              ranAt: dbString(row, "ran_at"),
              durationMs: typeof row.duration_ms === "number" ? row.duration_ms : undefined,
              status: dbString(row, "status") as AutomationExecution["status"],
              message: dbString(row, "message"),
            }))
            .sort((a, b) => b.ranAt.localeCompare(a.ranAt)),
          activity: (rowsByTable.get("activity_logs") ?? []).map((row) => ({
            id: dbString(row, "id"),
            at: dbString(row, "created_at"),
            actor: dbString(row, "actor", "user") as ActivityLog["actor"],
            action: dbString(row, "action"),
            detail: dbNullableString(row, "detail") ?? undefined,
          })),
          messages: [],
        };

        const { error: profileError } = await db.from("user_profiles").upsert({
          user_id: userId,
          full_name: loadedWorkspace.profile.name,
          timezone: loadedWorkspace.profile.timezone,
          work_start: loadedWorkspace.profile.workStart,
          work_end: loadedWorkspace.profile.workEnd,
          memory_enabled: loadedWorkspace.profile.memoryEnabled,
          onboarded: loadedWorkspace.profile.onboarded,
          notify_email: loadedWorkspace.profile.notifications.email,
          notify_in_app: loadedWorkspace.profile.notifications.inApp,
          notify_push: loadedWorkspace.profile.notifications.push,
        });
        if (profileError) throw new Error(`Profile initialization failed: ${profileError.message}`);

        if (!active) return true;
        setWs(loadedWorkspace);
        setPersistenceError(null);
        hydrated.current = true;
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown Supabase workspace error.";
        console.error("Unable to load the Supabase workspace:", error);
        if (active) setPersistenceError(message);
        return true;
      }
    };

    const loadLocalWorkspace = () => {
      ownerId.current = null;
      setPersistenceError(null);
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Workspace;
          if (parsed && parsed.profile && Array.isArray(parsed.tasks)) {
            const isLegacyDemo =
              parsed.profile.name === LEGACY_DEMO_ACCOUNT.name || parsed.profile.email === LEGACY_DEMO_ACCOUNT.email;
            if (isLegacyDemo) {
              const replaceLegacyName = (value: string) => value.split("Suman").join(DEMO_ACCOUNT.name.split(" ")[0]);
              setWs({
                ...parsed,
                profile: { ...parsed.profile, name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email },
                meetings: (parsed.meetings ?? []).map((meeting) => ({
                  ...meeting,
                  attendees: meeting.attendees.map((attendee) =>
                    attendee === LEGACY_DEMO_ACCOUNT.name ? DEMO_ACCOUNT.name : attendee,
                  ),
                })),
                emails: (parsed.emails ?? []).map((email) => ({ ...email, body: replaceLegacyName(email.body) })),
                messages: (parsed.messages ?? []).map((message) => ({
                  ...message,
                  content: replaceLegacyName(message.content),
                })),
              });
            } else {
              setWs(parsed);
            }
          } else {
            setWs(buildSeed());
          }
        } else {
          setWs(buildSeed());
        }
      } catch {
        console.error("Unable to read the local Axion workspace. Loading demo data.");
        setWs(buildSeed());
      }
      hydrated.current = true;
    };

    const load = async () => {
      if (user?.mode === "supabase") {
        setWs(emptyWorkspace(user.name, user.email));
        if (!(await loadSupabaseWorkspace())) loadLocalWorkspace();
      } else {
        loadLocalWorkspace();
      }
      if (active) setReady(true);
    };

    void load();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const reportPersistenceFailure = useCallback((operation: string, error: unknown) => {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`Supabase ${operation} failed:`, error);
    setPersistenceError(`${operation} failed: ${detail}`);
  }, []);

  const persistRow = useCallback(async (table: string, row: DbRow) => {
    if (user?.mode !== "supabase") return;
    const supabase = getSupabaseBrowser();
    const currentOwner = ownerId.current;
    if (!supabase || !currentOwner) {
      reportPersistenceFailure("Workspace save", new Error("The authenticated workspace is not ready."));
      return;
    }

    try {
      const { error } = await supabase.schema("a3").from(table).upsert({ ...row, user_id: currentOwner });
      if (error) reportPersistenceFailure(`${table} save`, error);
      else setPersistenceError(null);
    } catch (error) {
      reportPersistenceFailure(`${table} save`, error);
    }
  }, [reportPersistenceFailure, user?.mode]);

  const persistDelete = useCallback(async (table: string, id: string) => {
    if (user?.mode !== "supabase") return;
    const supabase = getSupabaseBrowser();
    const currentOwner = ownerId.current;
    if (!supabase || !currentOwner) {
      reportPersistenceFailure("Workspace delete", new Error("The authenticated workspace is not ready."));
      return;
    }

    try {
      const { error } = await supabase.schema("a3").from(table).delete().eq("id", id).eq("user_id", currentOwner);
      if (error) reportPersistenceFailure(`${table} delete`, error);
      else setPersistenceError(null);
    } catch (error) {
      reportPersistenceFailure(`${table} delete`, error);
    }
  }, [reportPersistenceFailure, user?.mode]);

  useEffect(() => {
    if (!hydrated.current || user?.mode === "supabase") return;
    try {
      localStorage.setItem(KEY, JSON.stringify(ws));
    } catch {
      console.error("Unable to persist the local Axion workspace.");
    }
  }, [ws, user?.mode]);

  const log = useCallback((actor: ActivityLog["actor"], action: string, detail?: string) => {
    const entry: ActivityLog = {
      id: workspaceId("log", user?.mode === "supabase"),
      at: new Date().toISOString(),
      actor,
      action,
      detail,
    };
    setWs((prev) => ({ ...prev, activity: [entry, ...prev.activity].slice(0, 120) }));
    void persistRow("activity_logs", {
      id: entry.id,
      actor: entry.actor,
      action: entry.action,
      detail: entry.detail ?? null,
      created_at: entry.at,
    });
  }, [persistRow, user?.mode]);

  const api = useMemo<Ctx>(() => {
    const patchWs = (fn: (w: Workspace) => Workspace) => setWs((prev) => fn(prev));

    return {
      ws,
      ready,
      persistenceError,
      log,

      addTask: (t) => {
        const task: Task = {
          id: workspaceId("task", user?.mode === "supabase"),
          title: t.title,
          description: t.description,
          status: t.status ?? "todo",
          priority: t.priority ?? "medium",
          dueAt: t.dueAt ?? null,
          category: t.category ?? "General",
          subtasks: (t.subtasks ?? []).map((subtask) => ({
            ...subtask,
            id: workspaceId("sub", user?.mode === "supabase"),
          })),
          recurring: t.recurring ?? "none",
          createdAt: new Date().toISOString(),
        };
        patchWs((w) => ({ ...w, tasks: [task, ...w.tasks] }));
        void (async () => {
          await persistRow("tasks", {
            id: task.id,
            title: task.title,
            description: task.description ?? null,
            status: task.status,
            priority: task.priority,
            due_at: task.dueAt ?? null,
            category: task.category,
            recurring: task.recurring ?? "none",
            completed_at: task.completedAt ?? null,
            created_at: task.createdAt,
          });
          await Promise.all(task.subtasks.map((subtask, position) => persistRow("subtasks", {
            id: subtask.id,
            task_id: task.id,
            title: subtask.title,
            done: subtask.done,
            position,
          })));
        })();
        log("user", "Task created", task.title);
        return task;
      },

      updateTask: (id, patch) => {
        const updated = ws.tasks.find((task) => task.id === id);
        const next = updated ? { ...updated, ...patch } : null;
        patchWs((w) => ({ ...w, tasks: w.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
        if (next) {
          void persistRow("tasks", {
            id: next.id,
            title: next.title,
            description: next.description ?? null,
            status: next.status,
            priority: next.priority,
            due_at: next.dueAt ?? null,
            category: next.category,
            recurring: next.recurring ?? "none",
            completed_at: next.completedAt ?? null,
            created_at: next.createdAt,
          });
        }
      },

      toggleTask: (id) => {
        const task = ws.tasks.find((item) => item.id === id);
        if (task) {
          const status = task.status === "done" ? "todo" : "done";
          void persistRow("tasks", {
            id: task.id,
            title: task.title,
            description: task.description ?? null,
            status,
            priority: task.priority,
            due_at: task.dueAt ?? null,
            category: task.category,
            recurring: task.recurring ?? "none",
            completed_at: status === "done" ? new Date().toISOString() : null,
            created_at: task.createdAt,
          });
        }
        patchWs((w) => ({
          ...w,
          tasks: w.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: t.status === "done" ? "todo" : "done",
                  completedAt: t.status === "done" ? null : new Date().toISOString(),
                }
              : t,
          ),
        }));
      },

      deleteTask: (id) => {
        patchWs((w) => ({ ...w, tasks: w.tasks.filter((t) => t.id !== id) }));
        void persistDelete("tasks", id);
        log("user", "Task deleted");
      },

      addSubtask: (taskId, title) => {
        const sub: Subtask = { id: workspaceId("sub", user?.mode === "supabase"), title, done: false };
        patchWs((w) => ({
          ...w,
          tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, subtasks: [...t.subtasks, sub] } : t)),
        }));
        const task = ws.tasks.find((item) => item.id === taskId);
        void persistRow("subtasks", {
          id: sub.id,
          task_id: taskId,
          title: sub.title,
          done: false,
          position: task?.subtasks.length ?? 0,
        });
      },

      toggleSubtask: (taskId, subId) => {
        const task = ws.tasks.find((item) => item.id === taskId);
        const subtask = task?.subtasks.find((item) => item.id === subId);
        if (subtask) {
          void persistRow("subtasks", {
            id: subtask.id,
            task_id: taskId,
            title: subtask.title,
            done: !subtask.done,
            position: task?.subtasks.indexOf(subtask) ?? 0,
          });
        }
        patchWs((w) => ({
          ...w,
          tasks: w.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) }
              : t,
          ),
        }));
      },

      addMeeting: (m) => {
        const meeting: Meeting = {
          id: workspaceId("mtg", user?.mode === "supabase"),
          title: m.title,
          startAt: m.startAt,
          endAt: m.endAt,
          attendees: m.attendees ?? [],
          location: m.location,
          videoLink: m.videoLink,
          agenda: m.agenda,
          notes: m.notes,
          reminderMinutes: m.reminderMinutes ?? 15,
          createdAt: new Date().toISOString(),
        };
        const event: CalendarEvent = {
          id: workspaceId("evt", user?.mode === "supabase"),
          title: meeting.title,
          startAt: meeting.startAt,
          endAt: meeting.endAt,
          kind: "meeting",
          meetingId: meeting.id,
        };
        patchWs((w) => {
          return { ...w, meetings: [meeting, ...w.meetings], events: [...w.events, event] };
        });
        void (async () => {
          await persistRow("meetings", {
            id: meeting.id,
            title: meeting.title,
            start_at: meeting.startAt,
            end_at: meeting.endAt,
            attendees: meeting.attendees,
            location: meeting.location ?? null,
            video_link: meeting.videoLink ?? null,
            agenda: meeting.agenda ?? null,
            notes: meeting.notes ?? null,
            summary: meeting.summary ?? null,
            reminder_minutes: meeting.reminderMinutes,
            created_at: meeting.createdAt,
          });
          await persistRow("calendar_events", {
            id: event.id,
            title: event.title,
            start_at: event.startAt,
            end_at: event.endAt,
            kind: event.kind,
            meeting_id: meeting.id,
          });
        })();
        log("user", "Meeting scheduled", `${meeting.title}`);
        return meeting;
      },

      updateMeeting: (id, patch) => {
        const meeting = ws.meetings.find((item) => item.id === id);
        const nextMeeting = meeting ? { ...meeting, ...patch } : null;
        if (nextMeeting) {
          void persistRow("meetings", {
            id: nextMeeting.id,
            title: nextMeeting.title,
            start_at: nextMeeting.startAt,
            end_at: nextMeeting.endAt,
            attendees: nextMeeting.attendees,
            location: nextMeeting.location ?? null,
            video_link: nextMeeting.videoLink ?? null,
            agenda: nextMeeting.agenda ?? null,
            notes: nextMeeting.notes ?? null,
            summary: nextMeeting.summary ?? null,
            reminder_minutes: nextMeeting.reminderMinutes,
            created_at: nextMeeting.createdAt,
          });
          ws.events.filter((event) => event.meetingId === id).forEach((event) => {
            void persistRow("calendar_events", {
              id: event.id,
              title: patch.title ?? event.title,
              start_at: patch.startAt ?? event.startAt,
              end_at: patch.endAt ?? event.endAt,
              kind: event.kind,
              meeting_id: id,
            });
          });
        }
        patchWs((w) => ({
          ...w,
          meetings: w.meetings.map((m) => (m.id === id ? { ...m, ...patch } : m)),
          events: w.events.map((e) =>
            e.meetingId === id
              ? {
                  ...e,
                  title: patch.title ?? e.title,
                  startAt: patch.startAt ?? e.startAt,
                  endAt: patch.endAt ?? e.endAt,
                }
              : e,
          ),
        }));
      },

      deleteMeeting: (id) => {
        patchWs((w) => ({
          ...w,
          meetings: w.meetings.filter((m) => m.id !== id),
          events: w.events.filter((e) => e.meetingId !== id),
        }));
        void persistDelete("meetings", id);
        log("user", "Meeting deleted");
      },

      addEvent: (e) => {
        const event = { ...e, id: workspaceId("evt", user?.mode === "supabase") };
        patchWs((w) => ({ ...w, events: [...w.events, event] }));
        void persistRow("calendar_events", {
          id: event.id,
          title: event.title,
          start_at: event.startAt,
          end_at: event.endAt,
          kind: event.kind,
          meeting_id: event.meetingId ?? null,
        });
        log("user", "Calendar event created", e.title);
      },

      deleteEvent: (id) => {
        patchWs((w) => ({ ...w, events: w.events.filter((e) => e.id !== id) }));
        void persistDelete("calendar_events", id);
      },

      addReminder: (r) => {
        const reminder: Reminder = {
          id: workspaceId("rem", user?.mode === "supabase"),
          title: r.title,
          dueAt: r.dueAt,
          repeat: r.repeat ?? "none",
          channel: r.channel ?? "in_app",
          dismissed: false,
          linkedTaskId: r.linkedTaskId,
          createdAt: new Date().toISOString(),
        };
        patchWs((w) => ({ ...w, reminders: [reminder, ...w.reminders] }));
        void persistRow("reminders", {
          id: reminder.id,
          title: reminder.title,
          due_at: reminder.dueAt,
          repeat_rule: reminder.repeat,
          channel: reminder.channel,
          dismissed: reminder.dismissed,
          snoozed_until: reminder.snoozedUntil ?? null,
          linked_task_id: reminder.linkedTaskId ?? null,
          created_at: reminder.createdAt,
        });
        log("user", "Reminder created", reminder.title);
        return reminder;
      },

      dismissReminder: (id) => {
        const reminder = ws.reminders.find((item) => item.id === id);
        if (reminder) {
          void persistRow("reminders", {
            id,
            title: reminder.title,
            due_at: reminder.dueAt,
            repeat_rule: reminder.repeat,
            channel: reminder.channel,
            dismissed: true,
            snoozed_until: reminder.snoozedUntil ?? null,
            linked_task_id: reminder.linkedTaskId ?? null,
            created_at: reminder.createdAt,
          });
        }
        patchWs((w) => ({
          ...w,
          reminders: w.reminders.map((r) => (r.id === id ? { ...r, dismissed: true } : r)),
        }));
      },

      snoozeReminder: (id, minutes) => {
        const until = new Date(Date.now() + minutes * 60000).toISOString();
        const reminder = ws.reminders.find((item) => item.id === id);
        if (reminder) {
          void persistRow("reminders", {
            id,
            title: reminder.title,
            due_at: until,
            repeat_rule: reminder.repeat,
            channel: reminder.channel,
            dismissed: reminder.dismissed,
            snoozed_until: until,
            linked_task_id: reminder.linkedTaskId ?? null,
            created_at: reminder.createdAt,
          });
        }
        patchWs((w) => ({
          ...w,
          reminders: w.reminders.map((r) => (r.id === id ? { ...r, snoozedUntil: until, dueAt: until } : r)),
        }));
        log("user", "Reminder snoozed", `${minutes} minutes`);
      },

      deleteReminder: (id) => {
        patchWs((w) => ({ ...w, reminders: w.reminders.filter((r) => r.id !== id) }));
        void persistDelete("reminders", id);
      },

      markEmailRead: (id) => {
        const email = ws.emails.find((item) => item.id === id);
        if (email) {
          void persistRow("emails", {
            id,
            from_email: email.from,
            from_name: email.fromName,
            subject: email.subject,
            body: email.body,
            received_at: email.receivedAt,
            read: true,
            important: email.important,
            category: email.category,
            is_draft: Boolean(email.isDraft),
          });
        }
        patchWs((w) => ({ ...w, emails: w.emails.map((e) => (e.id === id ? { ...e, read: true } : e)) }));
      },

      toggleImportant: (id) => {
        const email = ws.emails.find((item) => item.id === id);
        if (email) {
          void persistRow("emails", {
            id,
            from_email: email.from,
            from_name: email.fromName,
            subject: email.subject,
            body: email.body,
            received_at: email.receivedAt,
            read: email.read,
            important: !email.important,
            category: email.category,
            is_draft: Boolean(email.isDraft),
          });
        }
        patchWs((w) => ({ ...w, emails: w.emails.map((e) => (e.id === id ? { ...e, important: !e.important } : e)) }));
      },

      deleteEmail: (id) => {
        patchWs((w) => ({ ...w, emails: w.emails.filter((email) => email.id !== id) }));
        void persistDelete("emails", id);
      },

      addDraft: (d) => {
        const draft: Email = {
          id: workspaceId("draft", user?.mode === "supabase"),
          from: ws.profile.email,
          fromName: ws.profile.name,
          subject: d.subject,
          body: `To: ${d.to}\n\n${d.body}`,
          receivedAt: new Date().toISOString(),
          read: true,
          important: false,
          category: "work",
          isDraft: true,
        };
        patchWs((w) => ({ ...w, emails: [draft, ...w.emails] }));
        void persistRow("emails", {
          id: draft.id,
          from_email: draft.from,
          from_name: draft.fromName,
          subject: draft.subject,
          body: draft.body,
          received_at: draft.receivedAt,
          read: draft.read,
          important: draft.important,
          category: draft.category,
          is_draft: true,
        });
        log("ai", "Email draft created", d.subject);
        return draft;
      },

      addNote: (n) => {
        const note: Note = {
          id: workspaceId("note", user?.mode === "supabase"),
          title: n.title,
          body: n.body,
          tags: n.tags ?? [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        patchWs((w) => ({ ...w, notes: [note, ...w.notes] }));
        void persistRow("notes", {
          id: note.id,
          title: note.title,
          body: note.body,
          tags: note.tags,
          created_at: note.createdAt,
          updated_at: note.updatedAt,
        });
        log("user", "Note created", note.title);
        return note;
      },

      updateNote: (id, patch) => {
        const note = ws.notes.find((item) => item.id === id);
        const updatedAt = new Date().toISOString();
        if (note) {
          const next = { ...note, ...patch, updatedAt };
          void persistRow("notes", {
            id,
            title: next.title,
            body: next.body,
            tags: next.tags,
            created_at: next.createdAt,
            updated_at: next.updatedAt,
          });
        }
        patchWs((w) => ({
          ...w,
          notes: w.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt } : n)),
        }));
      },

      deleteNote: (id) => {
        patchWs((w) => ({ ...w, notes: w.notes.filter((n) => n.id !== id) }));
        void persistDelete("notes", id);
      },

      addMemory: (m) => {
        const memory: Memory = { ...m, id: workspaceId("mem", user?.mode === "supabase"), approved: true, createdAt: new Date().toISOString() };
        patchWs((w) => ({ ...w, memories: [memory, ...w.memories] }));
        void persistRow("user_memories", {
          id: memory.id,
          key: memory.key,
          value: memory.value,
          category: memory.category,
          approved: memory.approved,
          created_at: memory.createdAt,
        });
        log("user", "Memory saved", m.key);
      },

      updateMemory: (id, patch) => {
        const memory = ws.memories.find((item) => item.id === id);
        if (memory) {
          const next = { ...memory, ...patch };
          void persistRow("user_memories", {
            id,
            key: next.key,
            value: next.value,
            category: next.category,
            approved: next.approved,
            created_at: next.createdAt,
          });
        }
        patchWs((w) => ({ ...w, memories: w.memories.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
      },

      deleteMemory: (id) => {
        patchWs((w) => ({ ...w, memories: w.memories.filter((m) => m.id !== id) }));
        void persistDelete("user_memories", id);
        log("user", "Memory deleted");
      },

      updateProfile: (patch) => {
        const profile = { ...ws.profile, ...patch };
        patchWs((w) => ({ ...w, profile }));
        if (ownerId.current) {
          const supabase = getSupabaseBrowser();
          if (supabase) {
            void (async () => {
              try {
                const { error } = await supabase.schema("a3").from("user_profiles").upsert({
                  user_id: ownerId.current,
                  full_name: profile.name,
                  timezone: profile.timezone,
                  work_start: profile.workStart,
                  work_end: profile.workEnd,
                  memory_enabled: profile.memoryEnabled,
                  onboarded: profile.onboarded,
                  notify_email: profile.notifications.email,
                  notify_in_app: profile.notifications.inApp,
                  notify_push: profile.notifications.push,
                });
                if (error) reportPersistenceFailure("Profile save", error);
                else setPersistenceError(null);
              } catch (error) {
                reportPersistenceFailure("Profile save", error);
              }
            })();
          }
        }
      },

      toggleAutomation: (id) => {
        const automation = ws.automations.find((item) => item.id === id);
        if (automation) {
          void persistRow("automations", {
            id,
            name: automation.name,
            description: automation.description ?? null,
            enabled: !automation.enabled,
            runs: automation.runs,
            last_run_at: automation.lastRunAt ?? null,
            created_at: automation.createdAt,
          });
        }
        patchWs((w) => ({
          ...w,
          automations: w.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
        }));
      },

      addAutomation: (a) => {
        const automation: Automation = {
          id: workspaceId("auto", user?.mode === "supabase"),
          name: a.name,
          description: a.description,
          enabled: true,
          steps: a.steps.map((step) => ({
            ...step,
            id: workspaceId("step", user?.mode === "supabase"),
          })),
          runs: 0,
          createdAt: new Date().toISOString(),
        };
        patchWs((w) => ({ ...w, automations: [automation, ...w.automations] }));
        void (async () => {
          await persistRow("automations", {
            id: automation.id,
            name: automation.name,
            description: automation.description ?? null,
            enabled: automation.enabled,
            runs: automation.runs,
            last_run_at: automation.lastRunAt ?? null,
            created_at: automation.createdAt,
          });
          await Promise.all(automation.steps.map((step, position) => persistRow("automation_steps", {
            id: step.id,
            automation_id: automation.id,
            type: step.type,
            label: step.label,
            config: step.config ?? {},
            position,
          })));
        })();
        log("user", "Automation created", automation.name);
        return automation;
      },

      deleteAutomation: (id) => {
        patchWs((w) => ({ ...w, automations: w.automations.filter((a) => a.id !== id) }));
        void persistDelete("automations", id);
        log("user", "Automation deleted");
      },

      recordExecution: (e) => {
        const exec: AutomationExecution = {
          ...e,
          id: workspaceId("exec", user?.mode === "supabase"),
          ranAt: new Date().toISOString(),
        };
        const automation = ws.automations.find((item) => item.id === e.automationId);
        if (automation) {
          void persistRow("automations", {
            id: automation.id,
            name: automation.name,
            description: automation.description ?? null,
            enabled: automation.enabled,
            runs: automation.runs + 1,
            last_run_at: exec.ranAt,
            created_at: automation.createdAt,
          });
        }
        void persistRow("automation_executions", {
          id: exec.id,
          automation_id: exec.automationId,
          status: exec.status,
          message: exec.message,
          ran_at: exec.ranAt,
          duration_ms: exec.durationMs ?? 0,
        });
        patchWs((w) => ({
          ...w,
          executions: [exec, ...w.executions].slice(0, 60),
          automations: w.automations.map((a) =>
            a.id === e.automationId
              ? { ...a, runs: a.runs + 1, lastRunAt: exec.ranAt }
              : a,
          ),
        }));
        log("automation", e.status === "success" ? "Automation ran" : "Automation failed", e.message);
      },

      recordRemoteExecution: (exec, runs) => {
        patchWs((w) => ({
          ...w,
          executions: [exec, ...w.executions.filter((item) => item.id !== exec.id)].slice(0, 60),
          automations: w.automations.map((automation) =>
            automation.id === exec.automationId
              ? { ...automation, runs, lastRunAt: exec.ranAt }
              : automation,
          ),
        }));
      },

      addMessage: (m) => {
        const msg: ChatMessage = { ...m, id: uid("msg"), at: new Date().toISOString() };
        patchWs((w) => ({ ...w, messages: [...w.messages, msg] }));
        return msg;
      },

      updateMessage: (id, patch) => {
        patchWs((w) => ({ ...w, messages: w.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
      },

      clearChat: () => {
        patchWs((w) => ({ ...w, messages: [] }));
      },

      resetDemo: () => {
        if (user?.mode === "supabase") {
          reportPersistenceFailure("Demo reset", new Error("Reset is available only in Demo Mode."));
          return;
        }
        setWs(buildSeed());
        log("system", "Demo workspace reset");
      },
    };
  }, [
    ws,
    ready,
    persistenceError,
    log,
    persistRow,
    persistDelete,
    reportPersistenceFailure,
    user,
  ]);

  return <WorkspaceContext.Provider value={api}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}

export function useTaskStats() {
  const { ws } = useWorkspace();
  const open = ws.tasks.filter((t) => t.status !== "done");
  const done = ws.tasks.filter((t) => t.status === "done");
  const overdue = open.filter((t) => t.dueAt && new Date(t.dueAt).getTime() < Date.now());
  const dueToday = open.filter((t) => {
    if (!t.dueAt) return false;
    return new Date(t.dueAt).toDateString() === new Date().toDateString();
  });
  const score = ws.tasks.length
    ? Math.round((done.length / ws.tasks.length) * 70 + Math.max(0, 30 - overdue.length * 6))
    : 0;
  return { open, done, overdue, dueToday, score: Math.min(100, score) };
}
