"use client";

import React from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Clock, Plus, Play, Timer, Trash2, Workflow, Zap, ChevronDown } from "lucide-react";
import { Badge, Card, EmptyState, Field, Modal, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate, fmtTime, relativeTime } from "@/lib/utils";
import type { Automation, StepType } from "@/lib/types";
import { SpotlightCard } from "@/components/MotionPrimitives";
import { useAuth } from "@/lib/auth";
import { getSupabaseBrowser } from "@/lib/supabase";

const TRIGGERS = [
  "When a meeting is scheduled",
  "When an important email arrives",
  "Every day at 8:00 AM",
  "When a task becomes overdue",
  "After a meeting ends",
];

const CONDITIONS = [
  "If the meeting starts in the next 48 hours",
  "If the sender is marked important",
  "If the task priority is high or urgent",
  "Always run",
];

const ACTIONS = [
  "Create a preparation task",
  "Send a reminder 30 minutes before",
  "Summarize the email in two lines",
  "Notify me in the app",
  "Generate today's schedule",
  "Suggest a new deadline",
];

export default function AutomationsPage() {
  const { ws, toggleAutomation, addAutomation, deleteAutomation, recordExecution, recordRemoteExecution } = useWorkspace();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"workflows" | "history">("workflows");
  const [runningId, setRunningId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", trigger: TRIGGERS[0], condition: CONDITIONS[0], action: ACTIONS[0] });

  const runLocal = (a: Automation, reason?: string) => {
    const started = performance.now();
    const now = Date.now();
    const overdue = ws.tasks.filter((task) => task.status !== "done" && task.dueAt && Date.parse(task.dueAt) < now);
    const upcomingMeetings = ws.meetings.filter((meeting) => {
      const start = Date.parse(meeting.startAt);
      return start >= now && start <= now + 48 * 60 * 60 * 1000;
    });
    const ok = a.enabled && !reason;
    const details = `Checked ${overdue.length} overdue task${overdue.length === 1 ? "" : "s"} and ${upcomingMeetings.length} meeting${upcomingMeetings.length === 1 ? "" : "s"} in the next 48 hours.`;
    recordExecution({
      automationId: a.id,
      durationMs: Math.max(0, Math.round(performance.now() - started)),
      status: ok ? "success" : "failed",
      message: reason
        ? `Server run was unavailable; local fallback recorded without applying server actions. ${reason}`
        : ok
          ? `Demo simulation: ${a.name} completed. ${details}`
          : `${a.name} is disabled — enable it before running.`,
    });
  };

  const run = async (automation: Automation) => {
    if (runningId) return;
    setRunningId(automation.id);
    try {
      const supabase = getSupabaseBrowser();
      if (user?.mode === "supabase" && supabase) {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw new Error(`Could not restore the Supabase session: ${error.message}`);
        const accessToken = data.session?.access_token;
        if (!accessToken) throw new Error("No active Supabase session was found.");

        const response = await fetch("/api/cron/automations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ automationId: automation.id }),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(typeof result.error === "string" ? result.error : `Server returned ${response.status}.`);
        }

        const result = await response.json();
        const execution = result.executions?.[0];
        if (
          !execution ||
          typeof execution.id !== "string" ||
          typeof execution.automationId !== "string" ||
          typeof execution.ranAt !== "string" ||
          typeof execution.durationMs !== "number" ||
          typeof execution.runs !== "number" ||
          !["success", "failed"].includes(execution.status) ||
          typeof execution.message !== "string"
        ) {
          throw new Error("The automation server returned an invalid execution record.");
        }
        recordRemoteExecution(execution, execution.runs);
        return;
      }

      runLocal(automation);
    } catch (error) {
      console.error("Unable to run the Axion automation on the server:", error);
      runLocal(automation, error instanceof Error ? error.message : "The server request failed.");
    } finally {
      setRunningId(null);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addAutomation({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      steps: [
        { id: "s1", type: "trigger", label: form.trigger },
        { id: "s2", type: "condition", label: form.condition },
        { id: "s3", type: "action", label: form.action },
      ],
    });
    setOpen(false);
    setForm({ name: "", description: "", trigger: TRIGGERS[0], condition: CONDITIONS[0], action: ACTIONS[0] });
  };

  const stepStyle: Record<StepType, string> = {
    trigger: "bg-brand-tint text-brand-deep border-brand/25",
    condition: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
    action: "bg-bg text-ink border-line",
  };

  return (
    <div>
      <PageHead
        eyebrow="AUTOMATION ENGINE · AUDIT LOGGED"
        title="Work you should never do twice."
        sub="Trigger → condition → action. Enable a workflow and it runs on its own; every run is logged with its outcome."
        action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} /> New workflow</button>}
      />

      <div className="mb-5 flex w-fit rounded-full border border-line bg-bg p-0.5">
        {(["workflows", "history"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-4 py-1.5 text-[12.5px] font-medium capitalize transition-colors", tab === t ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink")}>
            {t} <span className="ml-1 text-[11px] text-muted">{t === "workflows" ? ws.automations.length : ws.executions.length}</span>
          </button>
        ))}
      </div>

      {tab === "workflows" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {ws.automations.map((a) => (
            <SpotlightCard key={a.id} className="flex flex-col rounded-2xl p-5 sm:p-6">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[14.5px] font-semibold text-ink">{a.name}</h3>
                  {a.description && <p className="mt-1 text-[12px] leading-relaxed text-muted">{a.description}</p>}
                </div>
                <button
                  onClick={() => toggleAutomation(a.id)}
                  className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", a.enabled ? "bg-brand" : "bg-line")}
                  aria-label="Toggle automation"
                >
                  <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", a.enabled ? "left-[22px]" : "left-0.5")} />
                </button>
              </div>

              <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                {a.steps.map((s, index) => (
                  <div key={s.id} className="relative min-w-0">
                    <div className={cn("relative min-w-0 rounded-xl border px-3 py-3 before:absolute before:left-3 before:right-3 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-orange-400/50 before:to-transparent", stepStyle[s.type])}>
                      <span className="block text-[9px] font-bold uppercase tracking-[0.12em]">{index + 1}. {s.type}</span>
                      <span className="mt-1 block break-words text-[11.5px] leading-snug">{s.label}</span>
                    </div>
                    {a.enabled && index < a.steps.length - 1 && (
                      <>
                        <svg aria-hidden="true" viewBox="0 0 24 10" className="pointer-events-none absolute -right-3 top-1/2 z-20 hidden h-[10px] w-6 -translate-y-1/2 overflow-visible md:block">
                          <path d="M0 5H24" stroke="rgba(249,115,22,0.28)" strokeWidth="1.5" />
                          <motion.path d="M0 5H24" stroke="#FDBA74" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 19" animate={{ strokeDashoffset: [24, 0] }} transition={{ duration: 1.1, repeat: Infinity, ease: "linear", delay: index * 0.18 }} style={{ filter: "drop-shadow(0 0 3px rgba(249,115,22,0.9))" }} />
                        </svg>
                        <svg aria-hidden="true" viewBox="0 0 10 24" className="pointer-events-none absolute -bottom-3 left-1/2 z-20 h-6 w-[10px] -translate-x-1/2 overflow-visible md:hidden">
                          <path d="M5 0V24" stroke="rgba(249,115,22,0.28)" strokeWidth="1.5" />
                          <motion.path d="M5 0V24" stroke="#FDBA74" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 19" animate={{ strokeDashoffset: [24, 0] }} transition={{ duration: 1.1, repeat: Infinity, ease: "linear", delay: index * 0.18 }} style={{ filter: "drop-shadow(0 0 3px rgba(249,115,22,0.9))" }} />
                        </svg>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Clock size={11} /> {a.runs} runs{a.lastRunAt ? ` · last ${relativeTime(a.lastRunAt)}` : ""}</span>
                {ws.executions.find((execution) => execution.automationId === a.id)?.durationMs !== undefined && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Timer size={11} /> {formatDuration(ws.executions.find((execution) => execution.automationId === a.id)?.durationMs ?? 0)}
                  </span>
                )}
                <Badge tone={a.enabled ? "ok" : "neutral"}>{a.enabled ? "Active" : "Paused"}</Badge>
                <div className="ml-auto flex gap-1.5">
                  <button onClick={() => void run(a)} disabled={runningId !== null} className="btn-ghost !px-2.5 !py-1.5 text-[11.5px] disabled:opacity-50">
                    <Play size={12} /> {runningId === a.id ? "Running…" : "Run now"}
                  </button>
                  <button onClick={() => deleteAutomation(a.id)} className="rounded-full p-1.5 text-muted hover:bg-[#FEE2E2] hover:text-danger" aria-label="Delete"><Trash2 size={13} /></button>
                </div>
              </div>
            </SpotlightCard>
          ))}

          {ws.automations.length === 0 && (
            <Card className="lg:col-span-2"><EmptyState icon={<Workflow size={20} />} title="No workflows yet" body="Start with the classic: when a meeting is scheduled, create a preparation task and remind me before it." action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={15} /> Build a workflow</button>} /></Card>
          )}
        </div>
      ) : (
        <Card className="p-0">
          <div className="divide-y divide-line">
            {ws.executions.map((x) => {
              const auto = ws.automations.find((a) => a.id === x.automationId);
              return (
                <div key={x.id} className="flex items-start gap-3 px-4 py-3">
                  <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", x.status === "success" ? "bg-[#DCFCE7] text-ok" : "bg-[#FEE2E2] text-danger")}>
                    {x.status === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-ink">{auto?.name ?? "Automation"}</div>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{x.message}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={x.status === "success" ? "ok" : "danger"}>{x.status}</Badge>
                    {x.durationMs !== undefined && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                        <Timer size={10} /> {formatDuration(x.durationMs)}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[10.5px] text-muted">{fmtDate(x.ranAt)} {fmtTime(x.ranAt)}</span>
                </div>
              );
            })}
            {ws.executions.length === 0 && <div className="px-5 py-12 text-center text-[13px] text-muted">No runs recorded yet.</div>}
          </div>
        </Card>
      )}

      <p className="mt-4 px-1 text-[11.5px] leading-relaxed text-muted">
        Demo mode records simulated runs locally. Configured deployments evaluate enabled workflows hourly and persist execution status and duration.
      </p>

      <Modal open={open} onClose={() => setOpen(false)} title="New workflow" wide
        footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={submit}>Create workflow</button></>}>
        <form onSubmit={submit}>
          <Field label="Name"><input className="input" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Meeting prep assistant" /></Field>
          <Field label="Description"><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this workflow take care of?" /></Field>

          {([
            { key: "trigger" as const, label: "Trigger", options: TRIGGERS, icon: Zap },
            { key: "condition" as const, label: "Condition", options: CONDITIONS, icon: ChevronDown },
            { key: "action" as const, label: "Action", options: ACTIONS, icon: Play },
          ]).map((block) => (
            <Field key={block.key} label={block.label}>
              <div className="relative">
                <select className="input appearance-none pr-8" value={form[block.key]} onChange={(e) => setForm({ ...form, [block.key]: e.target.value })}>
                  {block.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-3.5 text-muted" />
              </div>
            </Field>
          ))}

          <div className="rounded-xl2 border border-line bg-bg/50 p-3">
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-eyebrow text-muted">Preview</div>
            <div className="space-y-1">
              <div className="text-[12px]"><span className="badge bg-brand-tint text-brand-deep">When</span> <span className="text-ink/80">{form.trigger.replace(/^When\s+/i, "")}</span></div>
              <div className="text-[12px]"><span className="badge bg-[#FEF3C7] text-[#92400E]">If</span> <span className="text-ink/80">{form.condition}</span></div>
              <div className="text-[12px]"><span className="badge bg-bg text-muted">Then</span> <span className="text-ink/80">{form.action}</span></div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function formatDuration(durationMs: number) {
  return durationMs < 1000 ? `${durationMs} ms` : `${(durationMs / 1000).toFixed(2)} s`;
}
