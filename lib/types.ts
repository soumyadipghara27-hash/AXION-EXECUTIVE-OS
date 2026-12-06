export type Priority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "done";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueAt?: string | null;
  category: string;
  subtasks: Subtask[];
  recurring?: "none" | "daily" | "weekly" | "monthly";
  createdAt: string;
  completedAt?: string | null;
}

export type EventKind = "meeting" | "focus" | "personal" | "deadline";

export interface Meeting {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  attendees: string[];
  location?: string;
  videoLink?: string;
  agenda?: string;
  notes?: string;
  summary?: string;
  reminderMinutes: number;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  kind: EventKind;
  meetingId?: string;
}

export type ReminderChannel = "in_app" | "email" | "push";

export interface Reminder {
  id: string;
  title: string;
  dueAt: string;
  repeat: "none" | "daily" | "weekly" | "monthly";
  channel: ReminderChannel;
  dismissed: boolean;
  snoozedUntil?: string | null;
  linkedTaskId?: string;
  createdAt: string;
}

export interface Email {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  receivedAt: string;
  read: boolean;
  important: boolean;
  category: "work" | "hackathon" | "personal" | "finance" | "other";
  isDraft?: boolean;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Memory {
  id: string;
  key: string;
  value: string;
  category: "preference" | "contact" | "project" | "routine";
  approved: boolean;
  createdAt: string;
}

export type StepType = "trigger" | "condition" | "action";

export interface AutomationStep {
  id: string;
  type: StepType;
  label: string;
  config?: Record<string, string>;
}

export interface AutomationExecution {
  id: string;
  automationId: string;
  ranAt: string;
  durationMs?: number;
  status: "success" | "failed";
  message: string;
}

export interface Automation {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  steps: AutomationStep[];
  runs: number;
  lastRunAt?: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  at: string;
  actor: "user" | "ai" | "automation" | "system";
  action: string;
  detail?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
  toolCalls?: { name: string; ok: boolean; summary: string }[];
  pendingConfirm?: { tool: string; args: Record<string, unknown>; label: string } | null;
  actions?: {
    id: string;
    type: "task" | "reminder" | "meeting" | "draft" | "automation";
    title: string;
    href: string;
    undoable: boolean;
    undone?: boolean;
  }[];
}

export interface Profile {
  name: string;
  email: string;
  timezone: string;
  workStart: string;
  workEnd: string;
  memoryEnabled: boolean;
  onboarded: boolean;
  notifications: { email: boolean; inApp: boolean; push: boolean };
}

export interface Workspace {
  profile: Profile;
  tasks: Task[];
  meetings: Meeting[];
  events: CalendarEvent[];
  reminders: Reminder[];
  emails: Email[];
  notes: Note[];
  memories: Memory[];
  automations: Automation[];
  executions: AutomationExecution[];
  activity: ActivityLog[];
  messages: ChatMessage[];
}
