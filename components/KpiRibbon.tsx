"use client";

import { useState } from "react";
import { Mic, Send } from "lucide-react";
import { motion } from "framer-motion";
import { AnimatedNumber, SpotlightCard, StaggerItem } from "@/components/MotionPrimitives";

export function KpiRibbon({ done, open, today, overdue, onSubmitCommand }: {
  done: number; open: number; today: number; overdue: number; onSubmitCommand: (command: string) => void;
}) {
  const [command, setCommand] = useState("");
  const [listening, setListening] = useState(false);
  const completionPct = Math.round((done / Math.max(done + open, 1)) * 100);
  const cards = [
    { label: "Completion Velocity", value: completionPct, suffix: "%", sub: `${done} of ${done + open} closed`, badge: "On Track", tone: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400" },
    { label: "Active Pipeline", value: open, suffix: "", sub: "Open deliverables", badge: "Live", tone: "text-blue-600 bg-blue-500/10 dark:text-blue-400" },
    { label: "Scheduled Today", value: today, suffix: "", sub: "Priority focus items", badge: "Today", tone: "text-orange-600 bg-orange-500/10 dark:text-orange-400" },
    { label: "SLA / Overdue Risk", value: overdue, suffix: "", sub: overdue ? "Needs attention" : "All SLAs healthy", badge: overdue ? "Action" : "Clear", tone: overdue ? "text-rose-600 bg-rose-500/10 dark:text-rose-400" : "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400" },
  ];

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = "en-US";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e: any) => setCommand(e.results?.[0]?.[0]?.transcript ?? "");
    rec.start();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => (
          <StaggerItem key={card.label} delay={index * 0.06}>
          <SpotlightCard className="h-full rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{card.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${card.tone}`}>{card.badge}</span>
            </div>
            {card.label === "Completion Velocity" ? (
              <div className="mt-3 flex items-center gap-3">
                <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center">
                  <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="4" className="text-[var(--bg-surface-muted)]" />
                    <motion.circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="url(#completion-ring-gradient)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 27}
                      initial={{ strokeDashoffset: 2 * Math.PI * 27 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 27 * (1 - completionPct / 100) }}
                      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <defs>
                      <linearGradient id="completion-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FDBA74" />
                        <stop offset="100%" stopColor="#F97316" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="tabular-kpi text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
                    <AnimatedNumber value={card.value} suffix={card.suffix} />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{card.sub}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-2.5 tabular-kpi text-3xl font-bold tracking-tight text-[var(--text-primary)]"><AnimatedNumber value={card.value} suffix={card.suffix} /></div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{card.sub}</p>
              </>
            )}
          </SpotlightCard>
          </StaggerItem>
        ))}
      </div>
      <motion.form
        onSubmit={(e) => { e.preventDefault(); if (command.trim()) { onSubmitCommand(command.trim()); setCommand(""); } }}
        animate={{
          boxShadow: [
            "0 0 0 1px rgba(249,115,22,0.12), 0 8px 26px -18px rgba(249,115,22,0.18)",
            "0 0 0 1px rgba(249,115,22,0.28), 0 10px 32px -16px rgba(249,115,22,0.28)",
            "0 0 0 1px rgba(249,115,22,0.12), 0 8px 26px -18px rgba(249,115,22,0.18)",
          ],
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="enterprise-card accent-spotlight rounded-2xl border border-orange-500/15 p-3.5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-[9px] font-bold tracking-wider text-orange-600 dark:text-orange-400">AX</span>
            <input value={command} onChange={(e) => setCommand(e.target.value)} placeholder='Command Axion — e.g. "/task Finalize the vendor audit by 4 PM"' className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none" />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={startVoice} title="Voice command" className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${listening ? "animate-pulse border-orange-500 bg-orange-500 text-white" : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"}`}><Mic size={15} /></button>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500">Execute <Send size={12} /></button>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5 pl-1">
          {["/task ", "/schedule ", "/draft-email ", "/briefing "].map((chip) => (
            <button key={chip} type="button" onClick={() => setCommand(chip)} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-orange-500/40">{chip.trim()}</button>
          ))}
        </div>
      </motion.form>
    </div>
  );
}
