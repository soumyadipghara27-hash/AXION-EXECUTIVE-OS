"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Zap, CheckSquare, StickyNote, Video } from "lucide-react";
import { useWorkspace } from "@/lib/store";

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { ws } = useWorkspace();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const routes = [
    ["/app", "Overview"], ["/app/assistant", "AI Assistant"], ["/app/tasks", "Tasks"], ["/app/calendar", "Calendar"],
    ["/app/meetings", "Meetings"], ["/app/reminders", "Reminders"], ["/app/emails", "Emails"], ["/app/notes", "Notes"],
    ["/app/automations", "Automations"], ["/app/briefing", "Daily Briefing"], ["/app/activity", "Activity"], ["/app/settings", "Settings"],
  ];
  const items = useMemo(() => [
    ...routes.map(([href, label]) => ({ label, detail: href, href, icon: Search })),
    ...ws.tasks.map((t) => ({ label: t.title, detail: "Task", href: "/app/tasks", icon: CheckSquare })),
    ...ws.notes.map((n) => ({ label: n.title, detail: "Note", href: "/app/notes", icon: StickyNote })),
    ...ws.meetings.map((m) => ({ label: m.title, detail: "Meeting", href: "/app/meetings", icon: Video })),
    { label: "Prioritize overdue tasks", detail: "Quick AI command", href: "/app/assistant?q=Show me all my overdue tasks", icon: Zap },
    { label: "Generate executive briefing", detail: "Quick AI command", href: "/app/assistant?q=Prepare my executive briefing", icon: Zap },
  ].filter((item) => `${item.label} ${item.detail}`.toLowerCase().includes(q.toLowerCase())).slice(0, 12), [q, ws]);

  useEffect(() => { if (!open) setQ(""); setIndex(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(i + 1, items.length - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
      if (e.key === "Enter" && items[index]) { e.preventDefault(); router.push(items[index].href); onClose(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, items, index, router, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search size={17} className="text-[var(--text-muted)]" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Axion..." className="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none" />
          <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">ESC</span>
        </div>
        <div className="max-h-[420px] p-2">
          {items.map((item, i) => {
            const Icon = item.icon;
            return <button key={`${item.label}-${i}`} onMouseEnter={() => setIndex(i)} onClick={() => { router.push(item.href); onClose(); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === index ? "bg-orange-500/10" : "hover:bg-[var(--bg-surface-muted)]"}`}><Icon size={16} className="text-orange-600" /><span className="flex-1 text-sm font-medium text-[var(--text-primary)]">{item.label}</span><span className="text-[11px] text-[var(--text-muted)]">{item.detail}</span></button>;
          })}
        </div>
      </div>
    </div>
  );
}
