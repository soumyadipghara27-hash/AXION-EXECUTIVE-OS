"use client";

import { useState } from "react";
import { Brain, Plus, Search, Sparkles, Trash2, BookOpen, Pencil, ShieldCheck } from "lucide-react";
import { Badge, Card, EmptyState, Field, Modal, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate } from "@/lib/utils";
import type { Memory } from "@/lib/types";

export default function NotesPage() {
  const { ws, addNote, updateNote, deleteNote, addMemory, updateMemory, deleteMemory, updateProfile } = useWorkspace();
  const [tab, setTab] = useState<"notes" | "memory">("notes");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ id?: string; title: string; body: string; tags: string } | null>(null);
  const [newMem, setNewMem] = useState<{ key: string; value: string; category: Memory["category"] }>({ key: "", value: "", category: "preference" });

  const notes = ws.notes.filter((n) => !q || (n.title + n.body + n.tags.join(" ")).toLowerCase().includes(q.toLowerCase()));
  const memoryOn = ws.profile.memoryEnabled;

  return (
    <div>
      <PageHead
        eyebrow="PRIVATE MEMORY · USER CONTROLLED"
        title="What Axion remembers."
        sub="Notes are yours to write. Memories are what Axion is allowed to recall about how you work — visible, editable and deletable at any time."
        action={tab === "notes" ? <button onClick={() => setEditing({ title: "", body: "", tags: "" })} className="btn-primary"><Plus size={16} /> New note</button> : undefined}
      />

      <div className="mb-5 flex w-fit rounded-full border border-line bg-bg p-0.5">
        {(["notes", "memory"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-4 py-1.5 text-[12.5px] font-medium capitalize transition-colors", tab === t ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink")}>
            {t === "notes" ? "Notes" : "Memory"} <span className="ml-1 text-[11px] text-muted">{t === "notes" ? ws.notes.length : ws.memories.length}</span>
          </button>
        ))}
      </div>

      {tab === "notes" && (
        <>
          <div className="mb-4 flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2">
            <Search size={15} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes…" className="w-full bg-transparent text-[13px] focus:outline-none" />
          </div>

          {notes.length === 0 ? (
            <Card><EmptyState icon={<BookOpen size={20} />} title="No notes yet" body="Keep the demo script, mentor feedback or architecture sketches here. Notes are searchable from the assistant too." action={<button onClick={() => setEditing({ title: "", body: "", tags: "" })} className="btn-primary"><Plus size={15} /> Write a note</button>} /></Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {notes.map((n) => (
                <Card key={n.id} className="group flex flex-col">
                  <div className="mb-1.5 flex items-start justify-between gap-2">
                    <h3 className="text-[14px] font-semibold leading-snug text-ink">{n.title}</h3>
                    <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <button onClick={() => setEditing({ id: n.id, title: n.title, body: n.body, tags: n.tags.join(", ") })} className="rounded-full p-1.5 text-muted hover:bg-bg hover:text-ink" aria-label="Edit">
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => deleteNote(n.id)} className="rounded-full p-1.5 text-muted hover:bg-[#FEE2E2] hover:text-danger" aria-label="Delete">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <p className="line-clamp-6 whitespace-pre-line text-[12.5px] leading-relaxed text-muted">{n.body}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                    {n.tags.map((t) => <Badge key={t}>{t}</Badge>)}
                    <span className="ml-auto text-[10.5px] text-muted">{fmtDate(n.updatedAt)}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "memory" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {ws.memories.map((m) => (
              <Card key={m.id}>
                <div className="mb-1.5 flex items-center gap-2">
                  <Badge tone="brand">{m.category}</Badge>
                  <span className="text-[12.5px] font-semibold text-ink">{m.key}</span>
                  <button onClick={() => deleteMemory(m.id)} className="ml-auto rounded-full p-1.5 text-muted hover:bg-[#FEE2E2] hover:text-danger" aria-label="Forget">
                    <Trash2 size={13} />
                  </button>
                </div>
                <textarea
                  className="w-full resize-none rounded-lg bg-bg/60 px-3 py-2 text-[12.5px] leading-relaxed text-ink/80 focus:outline-none focus:ring-2 focus:ring-brand/20"
                  rows={2}
                  value={m.value}
                  onChange={(e) => updateMemory(m.id, { value: e.target.value })}
                />
                <div className="mt-1 text-[10.5px] text-muted">Saved {fmtDate(m.createdAt)} · edit inline to correct it</div>
              </Card>
            ))}
            {ws.memories.length === 0 && (
              <Card><EmptyState icon={<Brain size={20} />} title="Nothing remembered" body="Axion only stores what you approve. Add a preference and it will start using it." /></Card>
            )}
          </div>

          <div className="space-y-4">
            <Card className={cn(!memoryOn && "opacity-60")}>
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                <ShieldCheck size={12} /> Memory control
              </div>
              <p className="mb-3 text-[12px] leading-relaxed text-muted">
                Turn memory off and Axion stops using anything stored here. Existing memories stay visible until you delete them.
              </p>
              <button
                onClick={() => updateProfile({ memoryEnabled: !memoryOn })}
                className={cn("relative h-6 w-11 rounded-full transition-colors", memoryOn ? "bg-brand" : "bg-line")}
                aria-label="Toggle memory"
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", memoryOn ? "left-[22px]" : "left-0.5")} />
              </button>
              <span className="ml-2 text-[12px] font-medium text-ink">{memoryOn ? "Memory on" : "Memory off"}</span>
            </Card>

            <Card>
              <div className="eyebrow mb-2">Add a memory</div>
              <input className="input mb-2" placeholder="Key — e.g. Working hours" value={newMem.key} onChange={(e) => setNewMem({ ...newMem, key: e.target.value })} />
              <textarea className="input mb-2 min-h-[70px]" placeholder="What should Axion remember?" value={newMem.value} onChange={(e) => setNewMem({ ...newMem, value: e.target.value })} />
              <select className="input mb-2" value={newMem.category} onChange={(e) => setNewMem({ ...newMem, category: e.target.value as Memory["category"] })}>
                <option value="preference">Preference</option>
                <option value="contact">Contact</option>
                <option value="project">Project</option>
                <option value="routine">Routine</option>
              </select>
              <button
                onClick={() => {
                  if (!newMem.key.trim() || !newMem.value.trim()) return;
                  addMemory(newMem);
                  setNewMem({ key: "", value: "", category: "preference" });
                }}
                className="btn-primary w-full !py-2 text-[12.5px]"
              >
                <Plus size={14} /> Save memory
              </button>
            </Card>

            <Card className="bg-brand-tint/40">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                <Sparkles size={11} /> Good to know
              </div>
              <p className="text-[11.5px] leading-relaxed text-ink/75">
                Axion never stores passwords, payment details or anything you have not approved. Memory is optional by design.
              </p>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit note" : "New note"}
        wide
        footer={
          <>
            <button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={() => {
                if (!editing || !editing.title.trim()) return;
                const tags = editing.tags.split(",").map((t) => t.trim()).filter(Boolean);
                if (editing.id) updateNote(editing.id, { title: editing.title, body: editing.body, tags });
                else addNote({ title: editing.title, body: editing.body, tags });
                setEditing(null);
              }}
            >
              Save note
            </button>
          </>
        }
      >
        {editing && (
          <>
            <Field label="Title"><input className="input" autoFocus value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Judge demo script" /></Field>
            <Field label="Body"><textarea className="input min-h-[220px] resize-y" value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} placeholder="Write it out…" /></Field>
            <Field label="Tags" hint="Comma separated"><input className="input" value={editing.tags} onChange={(e) => setEditing({ ...editing, tags: e.target.value })} placeholder="hackathon, demo" /></Field>
          </>
        )}
      </Modal>
    </div>
  );
}
