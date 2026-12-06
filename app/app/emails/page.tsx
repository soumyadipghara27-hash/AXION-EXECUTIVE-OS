"use client";

import { useState } from "react";
import { ArrowLeft, CornerUpLeft, Inbox, Mail, PenLine, Search, Sparkles, Star, Trash2 } from "lucide-react";
import { Badge, Card, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { requestAssistant } from "@/lib/ai";
import { cn, fmtDate, fmtTime } from "@/lib/utils";
import type { Email } from "@/lib/types";

export default function EmailsPage() {
  const { ws, markEmailRead, toggleImportant, addDraft } = useWorkspace();
  const [selected, setSelected] = useState<Email | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "important" | "drafts">("all");
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [summary, setSummary] = useState<{ emailId: string; text: string } | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const list = ws.emails.filter((e) => {
    const hitQ = !q || (e.subject + e.fromName + e.body).toLowerCase().includes(q.toLowerCase());
    const hitF =
      filter === "all" ? !e.isDraft
      : filter === "unread" ? !e.read && !e.isDraft
      : filter === "important" ? e.important && !e.isDraft
      : e.isDraft;
    return hitQ && hitF;
  });

  const open = (e: Email) => {
    setSelected(e);
    if (!e.read) markEmailRead(e.id);
  };

  const suggestReply = (e: Email) => {
    const body = `Hi ${e.fromName.split(" ")[0]},\n\nThanks for the note. I have read through it and it works for me.\n\nI will come prepared with the two-minute walkthrough and the repository link. If anything else is needed before then, let me know.\n\nBest,\n${ws.profile.name}`;
    setDraft({ subject: `Re: ${e.subject}`, body });
  };

  const summarizeSelected = async (email: Email) => {
    setSummaryLoading(true);
    try {
      const result = await requestAssistant(
        `Summarize this email in two concise sentences. Do not create any actions.\n\nSubject: ${email.subject}\nFrom: ${email.fromName} <${email.from}>\n\n${email.body}`,
        { ws },
      );
      setSummary({ emailId: email.id, text: result.reply });
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div>
      <PageHead
        eyebrow="ENCRYPTED INBOX · APPROVAL GATED"
        title="Inbox, triaged."
        sub="Search, read, summarise and draft. Nothing is sent from Axion — drafts wait for your explicit approval."
        action={
          <button onClick={() => setDraft({ subject: "", body: "" })} className="btn-primary">
            <PenLine size={15} /> New draft
          </button>
        }
      />

      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2">
          <Search size={15} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search emails…" className="w-full bg-transparent text-[13px] focus:outline-none" />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {(["all", "unread", "important", "drafts"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[12px] capitalize", filter === f ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
        <Card className="max-h-[70vh] overflow-y-auto p-0 scroll-thin">
          {list.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Inbox size={22} className="mx-auto mb-2 text-muted" />
              <p className="text-[13px] text-muted">No emails match this filter.</p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {list.map((e) => (
                <button key={e.id} onClick={() => open(e)} className={cn("block w-full px-4 py-3 text-left row-hover", selected?.id === e.id && "bg-brand-tint/40")}>
                  <div className="flex items-center gap-2">
                    {!e.read && !e.isDraft && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />}
                    <span className={cn("truncate text-[12.5px]", e.read || e.isDraft ? "text-muted" : "font-semibold text-ink")}>{e.fromName}</span>
                    <span className="ml-auto shrink-0 text-[10.5px] text-muted">{fmtDate(e.receivedAt, { day: "numeric", month: "short" })}</span>
                  </div>
                  <div className={cn("mt-0.5 truncate text-[13px]", e.read ? "text-ink/80" : "font-medium text-ink")}>{e.subject}</div>
                  <div className="mt-0.5 line-clamp-1 text-[11.5px] text-muted">{e.body}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {e.isDraft && <Badge tone="warn">Draft</Badge>}
                    {e.important && <Badge tone="brand"><Star size={9} /> Important</Badge>}
                    <Badge>{e.category}</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-0">
          {!selected ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center px-6 text-center">
              <Mail size={24} className="mb-3 text-muted" />
              <h3 className="text-[14px] font-semibold text-ink">Select an email</h3>
              <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-muted">Read it here, summarise it in one click, or ask Axion to suggest a reply.</p>
            </div>
          ) : (
            <div className="flex h-full flex-col">
              <div className="border-b border-line px-5 py-4">
                <button onClick={() => setSelected(null)} className="mb-3 inline-flex items-center gap-1 text-[11.5px] text-muted lg:hidden">
                  <ArrowLeft size={12} /> Back to inbox
                </button>
                <h2 className="font-sans text-[19px] font-semibold leading-snug tracking-[-0.025em] text-ink">{selected.subject}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <span className="font-medium text-ink">{selected.fromName}</span>
                  <span>&lt;{selected.from}&gt;</span>
                  <span>· {fmtDate(selected.receivedAt)} {fmtTime(selected.receivedAt)}</span>
                  <button onClick={() => toggleImportant(selected.id)} className={cn("ml-auto rounded-full p-1.5 hover:bg-bg", selected.important ? "text-brand" : "text-muted")} aria-label="Mark important">
                    <Star size={14} fill={selected.important ? "currentColor" : "none"} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 scroll-thin">
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink/85">{selected.body}</p>

                {summary?.emailId === selected.id && <div className="mt-5 rounded-xl2 border border-brand/20 bg-brand-tint/40 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                    <Sparkles size={11} /> Summary
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-ink/80">{summary.text}</p>
                </div>}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
                <button onClick={() => void summarizeSelected(selected)} disabled={summaryLoading} className="btn-ghost !py-2 text-[12.5px] disabled:opacity-60">
                  <Sparkles size={14} /> {summaryLoading ? "Summarizing…" : "AI Summary"}
                </button>
                <button onClick={() => suggestReply(selected)} className="btn-primary !py-2 text-[12.5px]">
                  <CornerUpLeft size={14} /> Draft Reply
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-xl3 border border-line bg-card shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h3 className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-ink">Draft email</h3>
              <button onClick={() => setDraft(null)} className="rounded-full p-1.5 text-muted hover:bg-bg" aria-label="Close">
                <Trash2 size={15} />
              </button>
            </div>
            <div className="space-y-3 px-5 py-4">
              <div>
                <span className="label">Subject</span>
                <input className="input" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} placeholder="Subject line" />
              </div>
              <div>
                <span className="label">Body</span>
                <textarea className="input min-h-[220px] resize-y font-sans" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Write your email…" />
              </div>
              <p className="rounded-lg bg-bg px-3 py-2 text-[11.5px] leading-relaxed text-muted">
                Saving stores this as a draft in your workspace. Axion never sends email, and in demo mode nothing leaves
                the app.
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
              <button onClick={() => setDraft(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => {
                  addDraft({ subject: draft.subject || "(no subject)", body: draft.body, to: selected?.from ?? "recipient" });
                  setDraft(null);
                }}
                className="btn-primary"
              >
                Save draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
