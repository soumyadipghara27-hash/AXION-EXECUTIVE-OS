"use client";

import { useState } from "react";
import { AlertTriangle, CalendarDays, Check, Clock, MapPin, Plus, Sparkles, Trash2, Users, Video, X } from "lucide-react";
import { Badge, Card, Field, Modal, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate, fmtTime, relativeTime } from "@/lib/utils";
import type { Meeting } from "@/lib/types";

function conflicts(a: { startAt: string; endAt: string }, b: { startAt: string; endAt: string }) {
  return new Date(a.startAt) < new Date(b.endAt) && new Date(b.startAt) < new Date(a.endAt);
}

export default function MeetingsPage() {
  const { ws, addMeeting, updateMeeting, deleteMeeting } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Meeting | null>(null);

  const today = new Date();
  const upcoming = ws.meetings
    .filter((m) => new Date(m.startAt).getTime() >= today.getTime() - 3600000)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
  const past = ws.meetings.filter((m) => new Date(m.startAt).getTime() < today.getTime() - 3600000).sort((a, b) => b.startAt.localeCompare(a.startAt));

  const [form, setForm] = useState({
    title: "",
    date: new Date().toISOString().slice(0, 10),
    start: "10:00",
    end: "10:30",
    attendees: "",
    location: "Google Meet",
    agenda: "",
    reminder: "15",
  });

  const draftStart = form.date && form.start ? new Date(`${form.date}T${form.start}`).toISOString() : null;
  const draftEnd = form.date && form.end ? new Date(`${form.date}T${form.end}`).toISOString() : null;
  const clash = draftStart && draftEnd ? ws.meetings.find((m) => conflicts({ startAt: draftStart, endAt: draftEnd }, m)) : undefined;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !draftStart || !draftEnd) return;
    addMeeting({
      title: form.title.trim(),
      startAt: draftStart,
      endAt: draftEnd,
      attendees: form.attendees.split(",").map((s) => s.trim()).filter(Boolean),
      location: form.location,
      videoLink: form.location.toLowerCase().includes("meet") ? "https://meet.google.com/a3-demo-link" : undefined,
      agenda: form.agenda.trim() || undefined,
      reminderMinutes: parseInt(form.reminder, 10),
    });
    setOpen(false);
    setForm({ ...form, title: "", agenda: "", attendees: "" });
  };

  const generateSummary = (m: Meeting) => {
    const base = m.notes || m.agenda || "No notes were captured for this meeting.";
    const summary = `${base.split(/\n+/).filter(Boolean).slice(0, 3).join(" ")} Decision: keep the scope tight and ship the working demo first. Follow-ups: send the repository link, confirm the next check-in, and update the README before submission.`;
    updateMeeting(m.id, { summary });
    setDetail({ ...m, summary });
  };

  return (
    <div>
      <PageHead
        eyebrow="MEETING INTELLIGENCE · PREPARED"
        title="Never walk into a room unprepared."
        sub="Attendees, agendas, reminders and conflict detection — plus a summary you can generate from your own notes."
        action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} /> Schedule meeting</button>}
      />

      <div className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
          Upcoming <span className="rounded-full bg-bg px-2 py-0.5 text-[11px] text-muted">{upcoming.length}</span>
        </h2>
        {upcoming.length === 0 ? (
          <Card><p className="py-6 text-center text-[13px] text-muted">No meetings scheduled. A good week for deep work.</p></Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {upcoming.map((m) => (
              <Card key={m.id} className="cursor-pointer transition-shadow hover:shadow-lift" >
                <div onClick={() => setDetail(m)}>
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="text-[14.5px] font-semibold leading-snug text-ink">{m.title}</h3>
                    <Badge tone="brand">{relativeTime(m.startAt)}</Badge>
                  </div>
                  <div className="space-y-1.5 text-[12px] text-muted">
                    <div className="flex items-center gap-1.5"><CalendarDays size={12} /> {fmtDate(m.startAt, { weekday: "short" })} · {fmtTime(m.startAt)} – {fmtTime(m.endAt)}</div>
                    <div className="flex items-center gap-1.5"><Users size={12} /> {m.attendees.length ? m.attendees.join(", ") : "No attendees yet"}</div>
                    <div className="flex items-center gap-1.5"><MapPin size={12} /> {m.location ?? "Not set"}</div>
                  </div>
                  {m.agenda && <p className="mt-2.5 line-clamp-2 rounded-lg bg-bg/60 px-2.5 py-2 text-[11.5px] leading-relaxed text-ink/70">{m.agenda}</p>}
                  <div className="mt-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Clock size={11} /> Reminder {m.reminderMinutes}m before</span>
                    {m.videoLink && <span className="inline-flex items-center gap-1 text-[11px] text-brand"><Video size={11} /> Video link</span>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {past.length > 0 && (
        <div>
          <h2 className="mb-3 text-[13px] font-semibold text-ink">Past meetings</h2>
          <Card className="p-0">
            <div className="divide-y divide-line">
              {past.map((m) => (
                <button key={m.id} onClick={() => setDetail(m)} className="flex w-full items-center gap-3 px-4 py-3 text-left row-hover">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-ink">{m.title}</div>
                    <div className="text-[11.5px] text-muted">{fmtDate(m.startAt)} · {m.attendees.length} attendees</div>
                  </div>
                  {m.summary ? <Badge tone="ok">Summarised</Badge> : <Badge>No summary</Badge>}
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule a meeting" wide
        footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={submit}>Create meeting</button></>}>
        <form onSubmit={submit}>
          <Field label="Title">
            <input className="input" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Mentor check-in · Automation track" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Date"><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Starts"><input type="time" className="input" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="Ends"><input type="time" className="input" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
          </div>

          {clash && (
            <div className="mb-4 flex items-start gap-2 rounded-xl2 border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2.5 text-[12px] text-[#92400E]">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>Conflict: this overlaps <strong>{clash.title}</strong> ({fmtTime(clash.startAt)} – {fmtTime(clash.endAt)}). You can still save it.</span>
            </div>
          )}

          <Field label="Attendees" hint="Comma separated">
            <input className="input" value={form.attendees} onChange={(e) => setForm({ ...form, attendees: e.target.value })} placeholder="Soumyadip Ghara, Ayan Mula" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Location">
              <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Reminder">
              <select className="input" value={form.reminder} onChange={(e) => setForm({ ...form, reminder: e.target.value })}>
                <option value="5">5 minutes before</option>
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
              </select>
            </Field>
          </div>
          <Field label="Agenda" hint="Optional — Axion can draft one from your notes later">
            <textarea className="input min-h-[80px]" value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} placeholder="1. Walk through the assistant&#10;2. Show the automation runner&#10;3. Agree what to cut" />
          </Field>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title ?? "Meeting"} wide
        footer={detail ? (
          <>
            <button onClick={() => { deleteMeeting(detail.id); setDetail(null); }} className="btn !px-3 !py-2 text-[12.5px] text-danger hover:bg-[#FEE2E2]">
              <Trash2 size={14} /> Delete
            </button>
            <button onClick={() => setDetail(null)} className="btn-ghost">Close</button>
          </>
        ) : null}>
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="brand">{fmtDate(detail.startAt, { weekday: "long" })}</Badge>
              <Badge>{fmtTime(detail.startAt)} – {fmtTime(detail.endAt)}</Badge>
              {detail.location && <Badge>{detail.location}</Badge>}
            </div>

            <div>
              <div className="eyebrow mb-1.5">Attendees</div>
              <div className="flex flex-wrap gap-1.5">
                {detail.attendees.length ? detail.attendees.map((a) => <Badge key={a}>{a}</Badge>) : <p className="text-[12.5px] text-muted">None added.</p>}
              </div>
            </div>

            {detail.agenda && (
              <div>
                <div className="eyebrow mb-1.5">Agenda</div>
                <p className="whitespace-pre-line rounded-xl2 bg-bg/60 p-3 text-[12.5px] leading-relaxed text-ink/80">{detail.agenda}</p>
              </div>
            )}

            {detail.summary ? (
              <div>
                <div className="eyebrow mb-1.5 flex items-center gap-1.5"><Sparkles size={11} className="text-brand" /> Summary</div>
                <p className="rounded-xl2 border border-brand/20 bg-brand-tint/50 p-3 text-[12.5px] leading-relaxed text-ink/80">{detail.summary}</p>
              </div>
            ) : (
              <button onClick={() => generateSummary(detail)} className="btn-ghost w-full !py-2 text-[12.5px]">
                <Sparkles size={14} className="text-brand" /> Generate summary from notes
              </button>
            )}

            {detail.videoLink && (
              <a href={detail.videoLink} target="_blank" rel="noreferrer" className="btn-primary w-full !py-2 text-[12.5px]">
                <Video size={14} /> Join video call
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
