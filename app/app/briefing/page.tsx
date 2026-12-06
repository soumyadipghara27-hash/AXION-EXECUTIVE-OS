"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bell, CalendarDays, CheckCircle2, Circle, Clock, Mail, Sparkles, Sun, Target, TrendingUp } from "lucide-react";
import { Badge, Card, Eyebrow } from "@/components/ui";
import { useTaskStats, useWorkspace } from "@/lib/store";
import { cn, fmtTime, greeting, isOverdue, relativeTime } from "@/lib/utils";

export default function BriefingPage() {
  const { ws, toggleTask } = useWorkspace();
  const { open, done, overdue, score } = useTaskStats();
  const router = useRouter();

  const today = new Date();
  const sameDay = (iso: string) => new Date(iso).toDateString() === today.toDateString();
  const meetings = ws.meetings.filter((m) => sameDay(m.startAt)).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const dueToday = open.filter((t) => t.dueAt && sameDay(t.dueAt));
  const reminders = ws.reminders.filter((r) => !r.dismissed && sameDay(r.dueAt));
  const important = ws.emails.filter((e) => e.important && !e.read);
  const deadlines = ws.events.filter((e) => e.kind === "deadline" && new Date(e.startAt).getTime() >= today.getTime()).slice(0, 3);

  const topPriority =
    open.filter((t) => t.priority === "urgent" || t.priority === "high").sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9"))[0] ?? open[0];

  const blocks = [
    { icon: CalendarDays, label: "Meetings", count: meetings.length, items: meetings.map((m) => `${fmtTime(m.startAt)} · ${m.title}`), href: "/app/meetings" },
    { icon: CheckCircle2, label: "Due today", count: dueToday.length, items: dueToday.map((t) => t.title), href: "/app/tasks" },
    { icon: Bell, label: "Reminders", count: reminders.length, items: reminders.map((r) => `${fmtTime(r.dueAt)} · ${r.title}`), href: "/app/reminders" },
    { icon: Mail, label: "Important email", count: important.length, items: important.map((e) => e.subject), href: "/app/emails" },
    { icon: Target, label: "Deadlines ahead", count: deadlines.length, items: deadlines.map((d) => `${d.title} · ${relativeTime(d.startAt)}`), href: "/app/calendar" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Eyebrow className="mb-2">DAILY EXECUTION · BRIEFING</Eyebrow>
          <h1 className="font-sans text-[30px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[38px]">
            {greeting()}, <span className="text-brand">{ws.profile.name.split(" ")[0]}.</span>
          </h1>
          <p className="mt-1.5 text-[13.5px] text-muted">
            {today.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · generated from your workspace
          </p>
        </div>
        <button onClick={() => router.push("/app/assistant?q=Prepare my schedule for tomorrow")} className="btn-ghost !py-2 text-[12.5px]">
          <Sparkles size={14} className="text-brand" /> Ask Axion to plan tomorrow
        </button>
      </div>

      {/* hero summary */}
      <Card className="bg-brand-tint/50">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand-deep">
              <Sun size={12} /> Today at a glance
            </div>
            <p className="font-sans text-[18px] font-medium leading-snug tracking-[-0.02em] text-ink sm:text-[21px]">
              You have {meetings.length} meeting{meetings.length === 1 ? "" : "s"}, {open.length} open task{open.length === 1 ? "" : "s"}
              {overdue.length > 0 && <> and {overdue.length} overdue item{overdue.length === 1 ? "" : "s"}</>}.
              {topPriority ? <> Your highest priority is <strong className="font-semibold text-brand-deep">{topPriority.title}</strong>.</> : " Your list is clear — a good day to get ahead."}
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <div className="min-w-[78px] rounded-xl border border-brand/20 bg-white/60 px-3 py-2.5 text-center">
              <div className="display text-[34px] leading-none text-brand">{score}</div>
              <div className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">Score</div>
            </div>
            <div className="min-w-[78px] rounded-xl border border-line bg-white/60 px-3 py-2.5 text-center">
              <div className="display text-[34px] leading-none">{done.length}</div>
              <div className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">Done</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {blocks.map((b) => (
            <Card key={b.label}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                  <b.icon size={15} className="text-brand" /> {b.label}
                  <span className="rounded-full bg-bg px-2 py-0.5 text-[10.5px] text-muted">{b.count}</span>
                </h2>
                <Link href={b.href} className="link-orange text-[11.5px]">Open <ArrowRight size={11} /></Link>
              </div>
              {b.items.length === 0 ? (
                <p className="text-[12.5px] text-muted">Nothing here — you are clear.</p>
              ) : (
                <ul className="space-y-1.5">
                  {b.items.slice(0, 4).map((i, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink/80">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" /> {i}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <TrendingUp size={14} className="text-brand" /> Recommended order
            </h2>
            <div className="space-y-2">
              {[...overdue, ...open.filter((t) => !overdue.includes(t))]
                .slice(0, 5)
                .map((t, i) => (
                  <button key={t.id} onClick={() => toggleTask(t.id)} className="flex w-full items-start gap-2.5 rounded-xl border border-line bg-bg/40 px-3 py-2 text-left transition-colors hover:border-brand/40">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-ink">{t.title}</span>
                      <span className={cn("block text-[10.5px]", isOverdue(t.dueAt) ? "text-danger" : "text-muted")}>
                        {t.priority}{t.dueAt ? ` · ${relativeTime(t.dueAt)}` : ""}
                      </span>
                    </span>
                    <Circle size={14} className="mt-0.5 shrink-0 text-muted" />
                  </button>
                ))}
              {open.length === 0 && <p className="text-[12.5px] text-muted">Nothing open. Enjoy the clear runway.</p>}
            </div>
          </Card>

          <Card className="bg-brand-tint/40">
            <h2 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <Sparkles size={14} className="text-brand" /> Why this order
            </h2>
            <ul className="space-y-2 text-[11.5px] leading-relaxed text-ink/75">
              <li>• Overdue items first — they cost you the most score and the most goodwill.</li>
              <li>• Then the urgent task with a deadline today.</li>
              <li>• Meetings sit around 4 PM, so the morning stays free for deep work.</li>
            </ul>
          </Card>

          <Card>
            <h2 className="mb-2 text-[13px] font-semibold text-ink">Coming up</h2>
            <div className="space-y-2">
              {ws.events
                .filter((e) => new Date(e.startAt).getTime() > Date.now())
                .sort((a, b) => a.startAt.localeCompare(b.startAt))
                .slice(0, 4)
                .map((e) => (
                  <div key={e.id} className="flex items-center gap-2 text-[12px]">
                    <Clock size={12} className="shrink-0 text-muted" />
                    <span className="min-w-0 flex-1 truncate text-ink/80">{e.title}</span>
                    <Badge>{relativeTime(e.startAt)}</Badge>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
