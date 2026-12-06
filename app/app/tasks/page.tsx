"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Filter,
  Plus,
  Search,
  Trash2,
  ListChecks,
  X,
} from "lucide-react";
import { Card, EmptyState, Field, Modal, PageHead, PriorityBadge, Badge } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate, fmtTime, isOverdue, relativeTime } from "@/lib/utils";
import type { Priority, Task, TaskStatus } from "@/lib/types";

const COLUMNS: { key: TaskStatus; label: string; hint: string }[] = [
  { key: "todo", label: "To do", hint: "Not started" },
  { key: "in_progress", label: "In progress", hint: "Being worked on" },
  { key: "done", label: "Done", hint: "Completed" },
];

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];

export default function TasksPage() {
  const { ws, addTask, toggleTask, deleteTask, updateTask, addSubtask, toggleSubtask } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Task | null>(null);
  const [q, setQ] = useState("");
  const [prio, setPrio] = useState<"all" | Priority>("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "kanban" | "priority">("kanban");

  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as Priority,
    dueDate: "",
    dueTime: "17:00",
    category: "General",
  });

  const categories = useMemo(() => Array.from(new Set(ws.tasks.map((t) => t.category))), [ws.tasks]);

  const filtered = ws.tasks.filter((t) => {
    const hitQ = !q || (t.title + " " + (t.description ?? "") + " " + t.category).toLowerCase().includes(q.toLowerCase());
    const hitP = prio === "all" || t.priority === prio;
    return hitQ && hitP;
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const dueAt = form.dueDate ? new Date(`${form.dueDate}T${form.dueTime}`).toISOString() : null;
    addTask({
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      dueAt,
      category: form.category.trim() || "General",
    });
    setForm({ title: "", description: "", priority: "medium", dueDate: "", dueTime: "17:00", category: "General" });
    setOpen(false);
  };

  return (
    <div>
      <PageHead
        eyebrow="TASK EXECUTION · SLA TRACKED"
        title="Everything you owe future you."
        sub="Drag a card between columns to change its status. Priorities and due dates are editable on every task."
        action={
          <button onClick={() => setOpen(true)} className="btn-primary">
            <Plus size={16} /> New task
          </button>
        }
      />

      <div className="mb-4 flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 w-fit">
        {(["list","kanban","priority"] as const).map((mode) => (
          <button key={mode} onClick={() => setView(mode)} className={cn("rounded-lg px-3 py-1.5 text-[11.5px] font-semibold capitalize transition", view === mode ? "bg-orange-500 text-white" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]")}>
            {mode === "list" ? "List View" : mode === "kanban" ? "Kanban Board" : "Priority View"}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2">
          <Search size={15} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tasks…"
            className="w-full bg-transparent text-[13px] focus:outline-none"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear search">
              <X size={14} className="text-muted hover:text-ink" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Filter size={14} className="shrink-0 text-muted" />
          {(["all", ...PRIORITIES] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPrio(p as any)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium capitalize transition-colors",
                prio === p ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink",
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {ws.tasks.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ListChecks size={20} />}
            title="No tasks yet"
            body="Add your first task, or just tell Axion in plain language — “add a task to finish the demo video by Friday”."
            action={
              <button onClick={() => setOpen(true)} className="btn-primary">
                <Plus size={15} /> Create a task
              </button>
            }
          />
        </Card>
      ) : view === "list" ? (
        <Card className="divide-y divide-line p-0">
          {filtered.map((t) => (
            <div key={t.id} onClick={() => setDetail(t)} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-bg/60">
              <button onClick={(e) => { e.stopPropagation(); toggleTask(t.id); }} className="text-muted">{t.status === "done" ? <CheckCircle2 size={16} className="text-ok" /> : <Circle size={16} />}</button>
              <div className="min-w-0 flex-1"><div className={cn("text-[13px] font-medium text-ink", t.status === "done" && "line-through")}>{t.title}</div><div className="mt-0.5 text-[10.5px] text-muted">{t.category}</div></div>
              <PriorityBadge priority={t.priority} />
              {t.dueAt && <span className="hidden text-[11px] text-muted sm:block">{relativeTime(t.dueAt)}</span>}
            </div>
          ))}
        </Card>
      ) : view === "priority" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {PRIORITIES.map((p) => {
            const items = filtered.filter((t) => t.priority === p);
            return <Card key={p} className="enterprise-card"><h2 className="mb-3 text-[12px] font-bold capitalize text-ink">{p} priority <span className="ml-1 text-muted">{items.length}</span></h2><div className="space-y-2">{items.map((t) => <button key={t.id} onClick={() => setDetail(t)} className="block w-full rounded-lg border border-line px-3 py-2 text-left text-[12.5px] text-ink hover:border-brand/40">{t.title}</button>)}</div></Card>;
          })}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = filtered.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId) updateTask(dragId, { status: col.key, completedAt: col.key === "done" ? new Date().toISOString() : null });
                  setDragId(null);
                }}
                className="rounded-xl2 border border-line bg-card/60 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div>
                    <h2 className="text-[13px] font-semibold text-ink">{col.label}</h2>
                    <p className="text-[11px] text-muted">{col.hint}</p>
                  </div>
                  <span className="rounded-full bg-bg px-2 py-0.5 text-[11px] font-semibold text-muted">{items.length}</span>
                </div>

                <div className="space-y-2">
                  {items.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDragId(t.id)}
                      onClick={() => setDetail(t)}
                      className={cn(
                        "group cursor-pointer rounded-xl2 border border-line bg-white p-3 shadow-card transition-all hover:-translate-y-[1px] hover:shadow-lift",
                        t.status === "done" && "opacity-70",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTask(t.id);
                          }}
                          className="mt-0.5 shrink-0 text-muted hover:text-ok"
                          aria-label="Toggle complete"
                        >
                          {t.status === "done" ? <CheckCircle2 size={16} className="text-ok" /> : <Circle size={16} />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className={cn("text-[13px] font-medium leading-snug text-ink", t.status === "done" && "line-through")}>
                            {t.title}
                          </div>
                          {t.description && <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{t.description}</p>}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <PriorityBadge priority={t.priority} />
                            <span className="badge bg-bg text-muted">{t.category}</span>
                            {t.dueAt && (
                              <span className={cn("inline-flex items-center gap-1 text-[11px]", isOverdue(t.dueAt) && t.status !== "done" ? "text-danger" : "text-muted")}>
                                <Clock size={10} /> {relativeTime(t.dueAt)}
                              </span>
                            )}
                          </div>
                          {t.subtasks.length > 0 && (
                            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                              <ListChecks size={11} />
                              {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length} subtasks
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {items.length === 0 && (
                    <div className="rounded-xl2 border border-dashed border-line px-3 py-6 text-center text-[11.5px] text-muted">
                      Drop a task here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* new task */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New task"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={submit}>Create task</button>
          </>
        }
      >
        <form onSubmit={submit}>
          <Field label="Title">
            <input className="input" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Finish the automation demo" />
          </Field>
          <Field label="Description" hint="Optional — what does done look like?">
            <textarea className="input min-h-[80px] resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Priority">
              <div className="relative">
                <select className="input appearance-none pr-8 capitalize" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-3.5 text-muted" />
              </div>
            </Field>
            <Field label="Category">
              <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Hackathon" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due date">
              <input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label="Due time">
              <input type="time" className="input" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} />
            </Field>
          </div>
          {categories.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, category: c })} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted hover:border-brand/40 hover:text-brand-deep">
                  {c}
                </button>
              ))}
            </div>
          )}
        </form>
      </Modal>

      {/* detail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title ?? "Task"} wide>
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={detail.priority} />
              <Badge>{detail.category}</Badge>
              <Badge tone={detail.status === "done" ? "ok" : "brand"}>{detail.status.replace("_", " ")}</Badge>
              {detail.dueAt && <Badge tone={isOverdue(detail.dueAt) && detail.status !== "done" ? "danger" : "neutral"}>{fmtDate(detail.dueAt)} · {fmtTime(detail.dueAt)}</Badge>}
            </div>

            {detail.description && <p className="text-[13.5px] leading-relaxed text-ink/80">{detail.description}</p>}

            <div>
              <div className="eyebrow mb-2">Subtasks</div>
              <div className="space-y-1.5">
                {detail.subtasks.map((s) => (
                  <button key={s.id} onClick={() => toggleSubtask(detail.id, s.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-bg">
                    {s.done ? <CheckCircle2 size={15} className="text-ok" /> : <Circle size={15} className="text-muted" />}
                    <span className={cn("text-[13px]", s.done && "text-muted line-through")}>{s.title}</span>
                  </button>
                ))}
                {detail.subtasks.length === 0 && <p className="text-[12.5px] text-muted">No subtasks yet.</p>}
              </div>
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const el = (e.currentTarget.elements.namedItem("sub") as HTMLInputElement);
                  if (el.value.trim()) {
                    addSubtask(detail.id, el.value.trim());
                    el.value = "";
                    setDetail({ ...detail, subtasks: [...detail.subtasks, { id: "tmp", title: el.value, done: false }] });
                  }
                }}
              >
                <input name="sub" className="input !py-1.5 text-[12.5px]" placeholder="Add a subtask and press Enter" />
              </form>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <div className="flex gap-1.5">
                {(["todo", "in_progress", "done"] as TaskStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      updateTask(detail.id, { status: s, completedAt: s === "done" ? new Date().toISOString() : null });
                      setDetail({ ...detail, status: s });
                    }}
                    className={cn("rounded-full border px-3 py-1.5 text-[11.5px] font-medium capitalize", detail.status === s ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink")}
                  >
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  deleteTask(detail.id);
                  setDetail(null);
                }}
                className="btn !px-3 !py-1.5 text-[12px] text-danger hover:bg-[#FEE2E2]"
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
