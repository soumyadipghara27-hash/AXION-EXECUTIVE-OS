"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  Bot,
  Check,
  CornerDownLeft,
  Loader2,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  User,
  Wrench,
  X,
  Zap,
  Eye,
  Undo2,
} from "lucide-react";
import { Card, Eyebrow } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { useWorkspace } from "@/lib/store";
import { getAssistantEngine, requestAssistant, suggestCommands, type AssistantResult, type Effect } from "@/lib/ai";
import { cn, fmtTime } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

const ExecutiveGlobeCanvas = dynamic(
  () => import("@/components/three/ExecutiveGlobeCanvas").then((module) => module.ExecutiveGlobeCanvas),
  { ssr: false },
);

const QUICK = [
  { icon: Zap, label: "Set a reminder", cmd: "Remind me to review the submission checklist tomorrow at 11 AM" },
  { icon: Sparkles, label: "Plan my day", cmd: "Prepare my schedule for tomorrow" },
  { icon: Wrench, label: "Draft an email", cmd: "Draft an email to my mentor requesting feedback on the Axion project" },
  { icon: Check, label: "What is pending?", cmd: "Show me all my pending tasks" },
];

function AssistantInner() {
  const store = useWorkspace();
  const { ws, addMessage, updateMessage, clearChat } = store;
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [streamed, setStreamed] = useState<{ id: string; text: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [engine, setEngine] = useState<"gemini" | "simulated">("simulated");
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognizer = useRef<any>(null);
  const busy = useRef(false);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setVoiceSupported(Boolean(SR));
  }, []);

  useEffect(() => {
    let active = true;
    void getAssistantEngine().then((status) => {
      if (active) setEngine(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const applyEffects = (effects: Effect[] = []) => {
    const actions: NonNullable<ChatMessage["actions"]> = [];
    for (const e of effects) {
      if (e.type === "task") {
        const task = store.addTask(e.payload);
        actions.push({ id: task.id, type: e.type, title: task.title, href: "/app/tasks", undoable: true });
      }
      if (e.type === "reminder") {
        const reminder = store.addReminder(e.payload);
        actions.push({ id: reminder.id, type: e.type, title: reminder.title, href: "/app/reminders", undoable: true });
      }
      if (e.type === "meeting") {
        const meeting = store.addMeeting(e.payload);
        actions.push({ id: meeting.id, type: e.type, title: meeting.title, href: "/app/meetings", undoable: true });
      }
      if (e.type === "draft") {
        const draft = store.addDraft(e.payload);
        actions.push({ id: draft.id, type: e.type, title: draft.subject, href: "/app/emails", undoable: true });
      }
      if (e.type === "automation") {
        store.recordExecution({
          automationId: e.payload.automationId,
          status: "success",
          message: `${e.payload.name} ran from the assistant.`,
        });
        actions.push({
          id: e.payload.automationId,
          type: e.type,
          title: e.payload.name,
          href: "/app/automations",
          undoable: false,
        });
      }
    }
    return actions;
  };

  const emit = (result: AssistantResult) => {
    if (result.engine) setEngine(result.engine);
    const actions = applyEffects(result.effects);
    const msg = addMessage({
      role: "assistant",
      content: "",
      toolCalls: result.toolCalls,
      pendingConfirm: result.pendingConfirm ?? null,
      actions: actions.length ? actions : undefined,
    });

    const full = result.reply;
    let i = 0;
    setStreamed({ id: msg.id, text: "" });
    const step = Math.max(3, Math.round(full.length / 70));
    const timer = setInterval(() => {
      i += step;
      if (i >= full.length) {
        clearInterval(timer);
        setStreamed(null);
        updateMessage(msg.id, { content: full });
      } else {
        setStreamed({ id: msg.id, text: full.slice(0, i) });
      }
    }, 18);
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy.current) return;
    busy.current = true;
    setInput("");
    addMessage({ role: "user", content: text });
    setThinking(true);
    try {
      const result = await requestAssistant(text, { ws });
      emit(result);
    } finally {
      setThinking(false);
      busy.current = false;
    }
  };

  useEffect(() => {
    if (initial) send(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [ws.messages.length, thinking, streamed]);

  const confirm = async (msg: ChatMessage) => {
    if (!msg.pendingConfirm) return;
    const pending = msg.pendingConfirm;
    updateMessage(msg.id, { pendingConfirm: null });
    setThinking(true);
    try {
      emit(await requestAssistant("", { ws }, pending));
    } finally {
      setThinking(false);
    }
  };

  const undoAction = (message: ChatMessage, action: NonNullable<ChatMessage["actions"]>[number]) => {
    if (!action.undoable || action.undone) return;
    if (action.type === "task") store.deleteTask(action.id);
    if (action.type === "reminder") store.deleteReminder(action.id);
    if (action.type === "meeting") store.deleteMeeting(action.id);
    if (action.type === "draft") store.deleteEmail(action.id);
    updateMessage(message.id, {
      actions: message.actions?.map((item) => (item.id === action.id ? { ...item, undone: true } : item)),
    });
  };

  const cancel = (msg: ChatMessage) => {
    updateMessage(msg.id, { pendingConfirm: null });
    addMessage({
      role: "assistant",
      content: "Cancelled — nothing was created. Tell me if you want to change the details and I will try again.",
    });
  };

  const toggleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (listening) {
      recognizer.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognizer.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center">
        <div className="relative h-36 w-36">
          <div aria-hidden="true" className="pointer-events-none absolute inset-[-18px] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.2),transparent_68%)] blur-xl" />
          <ExecutiveGlobeCanvas variant="hero" className="absolute inset-0" />
        </div>
        <div className="mt-1 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/[0.06] px-3 py-1 font-mono text-[9px] font-semibold tracking-[0.13em] text-orange-300">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          {engine === "gemini" ? "GEMINI 2.5 LIVE" : "SIMULATED DEMO"}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Eyebrow className="mb-2">AI assistant</Eyebrow>
          <h1 className="display text-[30px] leading-tight sm:text-[38px]">
            Talk to <em className="italic text-brand">Axion.</em>
          </h1>
          <p className="mt-1.5 text-[13.5px] text-muted">
            Plain language in, real actions out — tasks, reminders, meetings, drafts and automations.
          </p>
        </div>
        <button onClick={clearChat} className="btn-ghost !py-2 text-[12.5px]">
          <RotateCcw size={14} /> Clear chat
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card className="flex h-[calc(100vh-280px)] min-h-[520px] flex-col p-0">
          <div className="flex items-center gap-2.5 border-b border-line px-5 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
              AXION
            </span>
            <div className="flex-1">
              <div className="text-[13px] font-semibold text-ink">Your assistant</div>
              <div className="text-[11px] text-muted">
                {engine === "gemini" ? "Gemini 2.5 Flash · server AI" : "Deterministic local assistant"}
              </div>
            </div>
            <span className={cn("badge", engine === "gemini" ? "bg-[#DCFCE7] text-[#15803D]" : "bg-orange-100 text-orange-800")}>
              <span className={cn("h-1.5 w-1.5 rounded-full", engine === "gemini" ? "bg-ok" : "bg-orange-500")} />
              {engine === "gemini" ? "GEMINI 2.5 LIVE" : "SIMULATED DEMO"}
            </span>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 scroll-thin sm:px-5">
            {ws.messages.length === 0 && (
              <div className="mx-auto max-w-md py-8 text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">
                  <Sparkles size={20} />
                </span>
                <h2 className="display text-[22px]">What should I handle?</h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  Try “remind me to call my mentor tomorrow at 5 PM”, or pick a quick action on the right.
                </p>
              </div>
            )}

            {ws.messages.map((m) => {
              const streaming = streamed?.id === m.id;
              const body = streaming ? streamed!.text : m.content;
              return (
                <div key={m.id} className={cn("flex gap-2.5", m.role === "user" && "flex-row-reverse")}>
                  <span
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                      m.role === "user" ? "bg-ink text-white" : "bg-brand text-white",
                    )}
                  >
                    {m.role === "user" ? <User size={13} /> : <Bot size={13} />}
                  </span>

                  <div className={cn("min-w-0 max-w-[86%]", m.role === "user" && "text-right")}>
                    <div
                      className={cn(
                        "inline-block rounded-2xl px-4 py-2.5 text-left",
                        m.role === "user"
                          ? "rounded-br-md bg-ink text-white"
                          : "rounded-bl-md border border-line bg-white text-ink",
                      )}
                    >
                      {m.role === "user" ? <p className="text-[13px] leading-relaxed">{m.content}</p> : <RichText text={body || "…"} />}
                    </div>

                    {m.toolCalls && m.toolCalls.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.toolCalls.map((tc, i) => (
                          <div
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg/60 px-2.5 py-1.5 text-[11.5px] text-muted"
                          >
                            <Wrench size={11} className="text-brand" />
                            <code className="font-mono text-[11px] text-ink">{tc.name}</code>
                            <span>·</span>
                            <span>{tc.summary}</span>
                            {tc.ok ? <Check size={11} className="text-ok" /> : <X size={11} className="text-danger" />}
                          </div>
                        ))}
                      </div>
                    )}

                    {m.actions && m.actions.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {m.actions.map((action) => (
                          <div key={action.id} className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand-tint/40 px-3 py-2 text-left">
                            <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
                              {action.undone ? "Undone · " : "Action · "}{action.title}
                            </span>
                            {action.undoable && !action.undone && (
                              <button onClick={() => undoAction(m, action)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink">
                                <Undo2 size={12} /> Undo
                              </button>
                            )}
                            <button onClick={() => router.push(action.href)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-deep">
                              <Eye size={12} /> View
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.pendingConfirm && (
                      <div className="mt-2 rounded-xl2 border border-brand/30 bg-brand-tint/70 p-3 text-left">
                        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                          <ShieldCheck size={12} /> Needs your confirmation
                        </div>
                        <p className="mb-2.5 text-[12.5px] text-ink/80">
                          Axion will not run <strong>{m.pendingConfirm.label}</strong> until you approve it.
                        </p>
                        <div className="flex gap-2">
                          <button onClick={() => confirm(m)} className="btn-primary !px-3.5 !py-1.5 text-[12px]">
                            <Check size={13} /> Confirm
                          </button>
                          <button onClick={() => cancel(m)} className="btn-ghost !px-3.5 !py-1.5 text-[12px]">
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="mt-1 px-1 text-[10.5px] text-muted">{fmtTime(m.at)}</div>
                  </div>
                </div>
              );
            })}

            {thinking && (
              <div className="flex gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">
                  <Bot size={13} />
                </span>
                <div className="rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3">
                  <span className="dot-typing text-brand">
                    <span>●</span> <span>●</span> <span>●</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-line p-3 sm:p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-end gap-2 rounded-2xl border border-line bg-white px-3 py-2 focus-within:border-brand/40 focus-within:ring-4 focus-within:ring-brand/10"
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder="Tell Axion what you need…"
                className="max-h-32 w-full resize-none bg-transparent py-1.5 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none"
              />
              {voiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={cn("rounded-full p-2 transition-colors", listening ? "bg-danger text-white" : "text-muted hover:bg-bg hover:text-ink")}
                  aria-label="Voice input"
                  title="Voice input"
                >
                  {listening ? <Square size={14} /> : <Mic size={15} />}
                </button>
              )}
              <button type="submit" disabled={!input.trim() || thinking} className="btn-primary !px-3 !py-2" aria-label="Send">
                {thinking ? <Loader2 size={15} className="animate-spin" /> : <ArrowUp size={15} />}
              </button>
            </form>
            <div className="mt-2 flex items-center justify-between px-1">
              <span className="text-[10.5px] text-muted">
                <CornerDownLeft size={10} className="inline" /> Enter to send · Shift+Enter for a new line
              </span>
              <span className="font-mono text-[10px] text-muted">
                {engine === "gemini" ? "GEMINI 2.5 LIVE" : "SIMULATED DEMO"}
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="eyebrow mb-3">Quick actions</div>
            <div className="space-y-1.5">
              {QUICK.map((q) => (
                <button
                  key={q.label}
                  onClick={() => send(q.cmd)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-bg/40 px-3 py-2 text-left text-[12.5px] text-ink transition-colors hover:border-brand/40 hover:bg-brand-tint/50"
                >
                  <q.icon size={14} className="shrink-0 text-brand" />
                  {q.label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="eyebrow mb-3">Try saying</div>
            <div className="space-y-1">
              {suggestCommands().slice(0, 5).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="block w-full rounded-lg px-2 py-1.5 text-left text-[12px] leading-snug text-muted transition-colors hover:bg-bg hover:text-ink"
                >
                  “{s}”
                </button>
              ))}
            </div>
          </Card>

          <Card className="bg-brand-tint/50 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
              <ShieldCheck size={12} /> Guardrails
            </div>
            <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-ink/75">
              <li>• Meetings and automations need confirmation.</li>
              <li>• Emails are drafted, never sent.</li>
              <li>• Every action is written to your activity log.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-muted">Loading assistant…</div>}>
      <AssistantInner />
    </Suspense>
  );
}
