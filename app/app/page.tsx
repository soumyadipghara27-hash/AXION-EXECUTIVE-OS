"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Circle, Clock, Plus, Sparkles, Zap, CalendarDays } from "lucide-react";
import { useTaskStats, useWorkspace } from "@/lib/store";
import { fmtTime, greeting, isOverdue, relativeTime } from "@/lib/utils";
import { KpiRibbon } from "@/components/KpiRibbon";
import { StaggerItem } from "@/components/MotionPrimitives";

export default function OverviewPage() {
  const router = useRouter();
  const { ws, toggleTask, addTask } = useWorkspace();
  const { open, done, overdue, dueToday } = useTaskStats();
  const [quickTask, setQuickTask] = useState("");
  const today = new Date();
  const sameDay = (iso: string) => new Date(iso).toDateString() === today.toDateString();
  const todayEvents = ws.events.filter((e) => sameDay(e.startAt)).sort((a,b) => a.startAt.localeCompare(b.startAt));
  const priorityTasks = [...open].sort((a,b) => {
    const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
    return rank[a.priority] - rank[b.priority];
  }).slice(0,6);
  const reminders = ws.reminders.filter((r) => !r.dismissed).sort((a,b) => a.dueAt.localeCompare(b.dueAt)).slice(0,4);

  const submitCommand = (command: string) => router.push(`/app/assistant?q=${encodeURIComponent(command)}`);
  const addQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    addTask({ title: quickTask.trim(), category: "Executive", priority: "high" });
    setQuickTask("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--text-muted)]"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" /> Executive operations <span className="text-[var(--border-strong)]">/</span> Overview</div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[30px]">{greeting()}, {ws.profile.name.split(" ")[0]}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Operational</span>
          <span className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--text-secondary)]"><CalendarDays size={12} />{new Date().toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short" })}</span>
          <span className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--text-secondary)] sm:flex"><Zap size={12} className="text-orange-500" /> AI ready</span>
        </div>
      </div>

      <KpiRibbon done={done.length} open={open.length} today={dueToday.length} overdue={overdue.length} onSubmitCommand={submitCommand} />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <section className="enterprise-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Priority focus</p><h2 className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">Execution queue</h2></div>
              <Link href="/app/tasks" className="flex items-center gap-1 text-xs font-semibold text-orange-600">Open tasks <ArrowUpRight size={12} /></Link>
            </div>
            <form onSubmit={addQuickTask} className="mb-2 flex items-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-2">
              <Plus size={14} className="text-[var(--text-muted)]" /><input value={quickTask} onChange={(e) => setQuickTask(e.target.value)} placeholder="Add a priority task..." className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none" />
            </form>
            <div className="divide-y divide-[var(--border-subtle)]">
              {priorityTasks.map((task, index) => (
                <StaggerItem key={task.id} delay={index * 0.04}>
                <div className="flex items-center gap-3 py-2.5">
                  <button onClick={() => toggleTask(task.id)} className="text-[var(--text-muted)] hover:text-emerald-500">{task.status === "done" ? <CheckCircle2 size={17} /> : <Circle size={17} />}</button>
                  <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-medium text-[var(--text-primary)]">{task.title}</div><div className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">{task.category}</div></div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${task.priority === "urgent" || task.priority === "high" ? "bg-rose-500/10 text-rose-600" : "bg-blue-500/10 text-blue-600"}`}>{task.priority}</span>
                  {task.dueAt && <span className={`hidden items-center gap-1 text-[10.5px] sm:flex ${isOverdue(task.dueAt) ? "text-rose-600" : "text-[var(--text-muted)]"}`}><Clock size={10} />{relativeTime(task.dueAt)}</span>}
                </div>
                </StaggerItem>
              ))}
              {priorityTasks.length === 0 && <div className="py-8 text-center text-xs text-[var(--text-muted)]">Your execution queue is clear.</div>}
            </div>
          </section>

          <section className="enterprise-card rounded-2xl p-4">
            <div className="mb-3"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Today</p><h2 className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">Timeline & schedule</h2></div>
            {todayEvents.length ? <div className="space-y-2">{todayEvents.map((event) => <div key={event.id} className="flex items-center gap-3 rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2.5"><div className="w-14 text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">{fmtTime(event.startAt)}</div><span className="h-7 w-1 rounded-full bg-orange-500" /><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-[var(--text-primary)]">{event.title}</div><div className="text-[10.5px] capitalize text-[var(--text-muted)]">{event.kind}</div></div></div>)}</div> : <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-8 text-center text-xs text-[var(--text-muted)]">No events scheduled today.</div>}
          </section>
        </div>

        <div className="space-y-4 xl:col-span-4">
          <section className="enterprise-card accent-spotlight rounded-2xl p-4">
            <div className="flex items-center gap-2"><Sparkles size={15} className="text-orange-500" /><h2 className="text-sm font-bold text-[var(--text-primary)]">Executive briefing</h2></div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">{overdue.length ? `${overdue.length} item(s) need immediate attention. Start with ${overdue[0].title}.` : `No overdue risk. Protect the next focus window for ${open[0]?.title ?? "your top deliverable"}.`}</p>
            <Link href="/app/briefing" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600">View briefing <ArrowUpRight size={12} /></Link>
          </section>
          <section className="enterprise-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold text-[var(--text-primary)]">Active automations</h2><span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">{ws.automations.filter((a) => a.enabled).length} live</span></div>
            <div className="space-y-2">{ws.automations.filter((a) => a.enabled).slice(0,3).map((a, index) => <StaggerItem key={a.id} delay={index * 0.06}><div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2"><span className="h-2 w-2 rounded-full bg-emerald-500" /><span className="flex-1 truncate text-xs text-[var(--text-primary)]">{a.name}</span><span className="text-[10px] text-[var(--text-muted)]">{a.runs} runs</span></div></StaggerItem>)}</div>
          </section>
          <section className="enterprise-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold text-[var(--text-primary)]">Upcoming reminders</h2><Link href="/app/reminders" className="text-xs font-semibold text-orange-600">View all</Link></div>
            <div className="space-y-2">{reminders.map((r) => <div key={r.id} className="flex items-start gap-2 rounded-lg bg-[var(--bg-surface-muted)] px-3 py-2"><Clock size={12} className="mt-0.5 text-orange-500" /><div><div className="text-xs text-[var(--text-primary)]">{r.title}</div><div className="mt-0.5 text-[10px] text-[var(--text-muted)]">{fmtTime(r.dueAt)}</div></div></div>)}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
