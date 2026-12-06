"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Clock } from "lucide-react";
import { Card, Field, Modal, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { addDays, cn, fmtTime, startOfDay, toISODate } from "@/lib/utils";
import type { EventKind } from "@/lib/types";

const KIND_STYLE: Record<EventKind, { dot: string; chip: string }> = {
  meeting: { dot: "bg-brand", chip: "bg-brand-tint text-brand-deep" },
  focus: { dot: "bg-[#3B82F6]", chip: "bg-[#DBEAFE] text-[#1D4ED8]" },
  personal: { dot: "bg-ok", chip: "bg-[#DCFCE7] text-[#15803D]" },
  deadline: { dot: "bg-danger", chip: "bg-[#FEE2E2] text-[#B91C1C]" },
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const { ws, addEvent } = useWorkspace();
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [cursor, setCursor] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", date: toISODate(new Date()), start: "10:00", end: "11:00", kind: "focus" as EventKind });

  const eventsOn = (d: Date) => ws.events.filter((e) => new Date(e.startAt).toDateString() === d.toDateString());

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = new Date(monthStart);
  const offset = (monthStart.getDay() + 6) % 7;
  gridStart.setDate(gridStart.getDate() - offset);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

  const weekStart = addDays(startOfDay(cursor), -((cursor.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const step = (dir: number) => {
    if (view === "month") setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1));
    else if (view === "week") setCursor(addDays(cursor, dir * 7));
    else setCursor(addDays(cursor, dir));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addEvent({
      title: form.title.trim(),
      startAt: new Date(`${form.date}T${form.start}`).toISOString(),
      endAt: new Date(`${form.date}T${form.end}`).toISOString(),
      kind: form.kind,
    });
    setOpen(false);
    setForm({ title: "", date: toISODate(new Date()), start: "10:00", end: "11:00", kind: "focus" });
  };

  const label =
    view === "month"
      ? cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
      : view === "week"
        ? `${weekDays[0].toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${weekDays[6].toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
        : cursor.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <PageHead
        eyebrow="EXECUTIVE SCHEDULE · LIVE"
        title="Your time, mapped."
        sub="Day, week and month views. Meetings created here appear in the Meetings section with attendees and agendas."
        action={
          <button onClick={() => setOpen(true)} className="btn-primary">
            <Plus size={16} /> New event
          </button>
        }
      />

      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-1.5">
            <button onClick={() => step(-1)} className="rounded-full p-1.5 text-muted hover:bg-bg hover:text-ink" aria-label="Previous">
              <ChevronLeft size={17} />
            </button>
            <button onClick={() => setCursor(new Date())} className="btn-ghost !px-3 !py-1.5 text-[12px]">Today</button>
            <button onClick={() => step(1)} className="rounded-full p-1.5 text-muted hover:bg-bg hover:text-ink" aria-label="Next">
              <ChevronRight size={17} />
            </button>
            <h2 className="ml-2 font-sans text-[16px] font-semibold tracking-[-0.02em] text-ink">{label}</h2>
          </div>

          <div className="flex rounded-full border border-line bg-bg p-0.5">
            {(["day", "week", "month"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn("rounded-full px-3 py-1 text-[12px] font-medium capitalize transition-colors", view === v ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink")}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {view === "month" && (
          <div className="p-2 sm:p-3">
            <div className="grid grid-cols-7 border-b border-line pb-2">
              {DAYS.map((d) => (
                <div key={d} className="px-1 text-center text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((d) => {
                const evs = eventsOn(d);
                const inMonth = d.getMonth() === cursor.getMonth();
                const isToday = d.toDateString() === new Date().toDateString();
                return (
                  <button
                    key={d.toISOString()}
                    onClick={() => { setCursor(d); setView("day"); }}
                    className={cn(
                      "min-h-[86px] border-b border-r border-line/60 p-1.5 text-left align-top transition-colors last:border-r-0 hover:bg-bg/70",
                      !inMonth && "bg-bg/30",
                    )}
                  >
                    <div className={cn("mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold", isToday ? "bg-brand text-white" : inMonth ? "text-ink" : "text-muted/60")}>
                      {d.getDate()}
                    </div>
                    <div className="space-y-0.5">
                      {evs.slice(0, 2).map((e) => (
                        <div key={e.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium", KIND_STYLE[e.kind].chip)}>
                          {fmtTime(e.startAt).replace(":00", "")} {e.title}
                        </div>
                      ))}
                      {evs.length > 2 && <div className="px-1 text-[10px] text-muted">+{evs.length - 2} more</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {view === "week" && (
          <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-7 sm:divide-x sm:divide-y-0">
            {weekDays.map((d) => {
              const evs = eventsOn(d);
              const isToday = d.toDateString() === new Date().toDateString();
              return (
                <div key={d.toISOString()} className={cn("min-h-[180px] p-2", isToday && "bg-brand-tint/30")}>
                  <div className="mb-2 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{DAYS[(d.getDay() + 6) % 7]}</div>
                    <div className={cn("mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold", isToday ? "bg-brand text-white" : "text-ink")}>
                      {d.getDate()}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {evs.map((e) => (
                      <div key={e.id} className={cn("rounded-lg px-1.5 py-1", KIND_STYLE[e.kind].chip)}>
                        <div className="text-[9.5px] font-semibold opacity-80">{fmtTime(e.startAt)}</div>
                        <div className="truncate text-[10.5px] font-medium">{e.title}</div>
                      </div>
                    ))}
                    {evs.length === 0 && <div className="py-3 text-center text-[10px] text-muted">—</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === "day" && (
          <div className="p-4">
            {eventsOn(cursor).length === 0 ? (
              <div className="rounded-xl2 border border-dashed border-line py-14 text-center">
                <CalendarDays size={22} className="mx-auto mb-2 text-muted" />
                <p className="text-[13px] text-muted">Nothing scheduled on this day.</p>
                <button onClick={() => { setForm({ ...form, date: toISODate(cursor) }); setOpen(true); }} className="btn-ghost mt-3 !py-1.5 text-[12px]">
                  <Plus size={13} /> Add an event
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {eventsOn(cursor)
                  .sort((a, b) => a.startAt.localeCompare(b.startAt))
                  .map((e) => (
                    <div key={e.id} className="flex items-center gap-3 rounded-xl2 border border-line bg-white p-3">
                      <div className="w-[70px] shrink-0">
                        <div className="text-[12.5px] font-semibold text-ink">{fmtTime(e.startAt)}</div>
                        <div className="text-[11px] text-muted">{fmtTime(e.endAt)}</div>
                      </div>
                      <div className={cn("h-10 w-[3px] rounded-full", KIND_STYLE[e.kind].dot)} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-medium text-ink">{e.title}</div>
                        <div className="text-[11.5px] capitalize text-muted">{e.kind}</div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="mt-4 flex flex-wrap gap-4 px-1">
        {(Object.keys(KIND_STYLE) as EventKind[]).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5 text-[11.5px] capitalize text-muted">
            <span className={cn("h-2 w-2 rounded-full", KIND_STYLE[k].dot)} /> {k}
          </span>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New event"
        footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={submit}>Add event</button></>}
      >
        <form onSubmit={submit}>
          <Field label="Title">
            <input className="input" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Deep work · automation engine" />
          </Field>
          <Field label="Date">
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts"><input type="time" className="input" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="Ends"><input type="time" className="input" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
          </div>
          <Field label="Type">
            <div className="flex flex-wrap gap-1.5">
              {(["meeting", "focus", "personal", "deadline"] as EventKind[]).map((k) => (
                <button key={k} type="button" onClick={() => setForm({ ...form, kind: k })} className={cn("rounded-full border px-3 py-1.5 text-[12px] capitalize", form.kind === k ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink")}>
                  {k}
                </button>
              ))}
            </div>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
