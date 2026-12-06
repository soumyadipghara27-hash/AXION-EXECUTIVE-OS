"use client";

import { useState } from "react";
import { AlarmClock, Bell, BellOff, Check, Clock, Plus, Repeat, Trash2 } from "lucide-react";
import { Badge, Card, EmptyState, Field, Modal, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate, fmtTime, isOverdue, relativeTime } from "@/lib/utils";

export default function RemindersPage() {
  const { ws, addReminder, dismissReminder, snoozeReminder, deleteReminder } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"active" | "history">("active");
  const [form, setForm] = useState({
    title: "",
    date: new Date().toISOString().slice(0, 10),
    time: "17:00",
    repeat: "none" as "none" | "daily" | "weekly" | "monthly",
    channel: "in_app" as "in_app" | "email" | "push",
  });

  const active = ws.reminders.filter((r) => !r.dismissed).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const history = ws.reminders.filter((r) => r.dismissed).sort((a, b) => b.dueAt.localeCompare(a.dueAt));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addReminder({
      title: form.title.trim(),
      dueAt: new Date(`${form.date}T${form.time}`).toISOString(),
      repeat: form.repeat,
      channel: form.channel,
    });
    setOpen(false);
    setForm({ ...form, title: "" });
  };

  return (
    <div>
      <PageHead
        eyebrow="REMINDER CONTROL · SCHEDULED"
        title="The things you cannot afford to forget."
        sub="One-time and recurring reminders with snooze, dismiss and a full history. Scheduling is handled by the workspace, not a browser timer."
        action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} /> New reminder</button>}
      />

      <div className="mb-5 flex rounded-full border border-line bg-bg p-0.5 w-fit">
        {(["active", "history"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-4 py-1.5 text-[12.5px] font-medium capitalize transition-colors", tab === t ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink")}>
            {t} <span className="ml-1 text-[11px] text-muted">{t === "active" ? active.length : history.length}</span>
          </button>
        ))}
      </div>

      <Card className="p-0">
        {(tab === "active" ? active : history).length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Bell size={20} />}
              title={tab === "active" ? "No reminders set" : "Nothing dismissed yet"}
              body={tab === "active" ? "Ask Axion in the assistant, or add one here. Reminders appear in your notifications when they are due." : "Dismissed reminders will collect here so you can still see what you cleared."}
              action={tab === "active" ? <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={15} /> Create a reminder</button> : undefined}
            />
          </div>
        ) : (
          <div className="divide-y divide-line">
            {(tab === "active" ? active : history).map((r) => {
              const late = isOverdue(r.dueAt);
              return (
                <div key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", r.dismissed ? "bg-bg text-muted" : late ? "bg-[#FEE2E2] text-danger" : "bg-brand-tint text-brand")}>
                    {r.dismissed ? <BellOff size={16} /> : <AlarmClock size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={cn("text-[13.5px] font-medium text-ink", r.dismissed && "text-muted line-through")}>{r.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                      <span className="inline-flex items-center gap-1"><Clock size={11} /> {fmtDate(r.dueAt)} · {fmtTime(r.dueAt)}</span>
                      <span className={cn(late && !r.dismissed && "font-medium text-danger")}>{relativeTime(r.dueAt)}</span>
                      {r.repeat !== "none" && <span className="inline-flex items-center gap-1"><Repeat size={10} /> {r.repeat}</span>}
                      <Badge>{r.channel.replace("_", "-")}</Badge>
                    </div>
                  </div>
                  {!r.dismissed && (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => snoozeReminder(r.id, 15)} className="btn-ghost !px-2.5 !py-1.5 text-[11.5px]">Snooze 15m</button>
                      <button onClick={() => snoozeReminder(r.id, 60)} className="btn-ghost !px-2.5 !py-1.5 text-[11.5px]">1h</button>
                      <button onClick={() => dismissReminder(r.id)} className="btn !px-2.5 !py-1.5 text-[11.5px] text-ok hover:bg-[#DCFCE7]" title="Dismiss"><Check size={14} /></button>
                    </div>
                  )}
                  <button onClick={() => deleteReminder(r.id)} className="rounded-full p-1.5 text-muted hover:bg-[#FEE2E2] hover:text-danger" aria-label="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <p className="mt-4 px-1 text-[11.5px] leading-relaxed text-muted">
        Demo mode: notifications are in-app only. In a configured deployment, reminders are delivered by scheduled
        backend jobs with retries, and email delivery uses your configured provider.
      </p>

      <Modal open={open} onClose={() => setOpen(false)} title="New reminder"
        footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={submit}>Create reminder</button></>}>
        <form onSubmit={submit}>
          <Field label="What should I remind you about?">
            <input className="input" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Submit the Axion project" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Time"><input type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
          </div>
          <Field label="Repeat">
            <div className="flex flex-wrap gap-1.5">
              {(["none", "daily", "weekly", "monthly"] as const).map((r) => (
                <button key={r} type="button" onClick={() => setForm({ ...form, repeat: r })} className={cn("rounded-full border px-3 py-1.5 text-[12px] capitalize", form.repeat === r ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink")}>
                  {r}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Channel">
            <div className="flex flex-wrap gap-1.5">
              {(["in_app", "email", "push"] as const).map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, channel: c })} className={cn("rounded-full border px-3 py-1.5 text-[12px]", form.channel === c ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink")}>
                  {c.replace("_", "-")}
                </button>
              ))}
            </div>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
