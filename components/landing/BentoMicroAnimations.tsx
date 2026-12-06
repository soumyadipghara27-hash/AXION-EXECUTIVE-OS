"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal, Zap, CheckCircle2, Radio, Sparkles } from "lucide-react";

const COMMAND_SAMPLES = [
  { prompt: "Schedule Q4 board sync tomorrow 10 AM and prepare risk memo", tokens: ["MEETING · 10:00", "PREP MEMO", "APPROVAL READY"] },
  { prompt: "Flag overdue vendor invoices and draft CFO summary email", tokens: ["SLA RISK · 2", "DRAFT SAVED", "AUDIT LOGGED"] },
  { prompt: "Remind me to review Singapore expansion deck at 5 PM", tokens: ["REMINDER · 17:00", "PRIORITY · P1", "CALENDAR SYNC"] },
];

export function CommandParserWidget() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % COMMAND_SAMPLES.length), 3600);
    return () => clearInterval(id);
  }, []);
  const current = COMMAND_SAMPLES[idx];
  return (
    <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#07090E] p-4">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-500">
        <span className="flex items-center gap-1.5 text-orange-400"><Terminal className="h-3.5 w-3.5" /> Live Intent Engine</span>
        <span>38ms parse</span>
      </div>
      <div className="mt-3 min-h-[42px] font-mono text-xs leading-relaxed text-slate-200">
        <AnimatePresence mode="wait">
          <motion.div key={idx} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
            <span className="text-orange-500">&gt; </span>{current.prompt}
            <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.9, repeat: Infinity }} className="ml-1 inline-block h-3.5 w-1.5 bg-orange-400 align-middle" />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {current.tokens.map((tok, tIdx) => (
          <motion.span key={`${idx}-${tok}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + tIdx * 0.12 }} className="inline-flex items-center gap-1 rounded-md border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-orange-300">
            <Sparkles className="h-2.5 w-2.5" /> {tok}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

export function ElectroWorkflowWidget() {
  return (
    <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#07090E] p-4">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-500">
        <span className="flex items-center gap-1.5 text-orange-400"><Zap className="h-3.5 w-3.5" /> Autonomous Chain</span>
        <span className="text-emerald-400">99.94% SLA</span>
      </div>
      <div className="relative mt-4 grid grid-cols-3 items-center gap-2">
        <div className="pointer-events-none absolute left-6 right-6 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden bg-white/10">
          <motion.div animate={{ x: ["-40%", "140%"] }} transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }} className="h-full w-1/3 bg-gradient-to-r from-transparent via-orange-400 to-transparent" />
        </div>
        {[
          { step: "TRIGGER", label: "Meeting +30m" },
          { step: "FILTER", label: "VIP Attendee" },
          { step: "ACTION", label: "Brief Ready" },
        ].map((node, i) => (
          <motion.div key={node.step} animate={{ borderColor: ["rgba(255,255,255,0.08)", "rgba(249,115,22,0.55)", "rgba(255,255,255,0.08)"] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.6 }} className="relative z-10 rounded-xl border bg-[#0E1118] px-2.5 py-2.5 text-center">
            <div className="font-mono text-[9px] font-bold tracking-widest text-orange-400">{node.step}</div>
            <div className="mt-1 truncate text-[11px] font-medium text-white">{node.label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function BriefingScannerWidget() {
  const bars = [
    { label: "Board Prep", pct: 92, color: "bg-orange-500" },
    { label: "Capital Ops", pct: 74, color: "bg-amber-400" },
    { label: "Inbox Triage", pct: 86, color: "bg-emerald-400" },
  ];
  return (
    <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090E] p-4">
      <motion.div animate={{ y: ["-100%", "260%"] }} transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }} className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-orange-500/12 to-transparent" />
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-500">
        <span>07:00 Executive Digest</span><span className="text-orange-400">RANKED</span>
      </div>
      <div className="mt-3.5 space-y-2.5">
        {bars.map((bar, i) => (
          <div key={bar.label}>
            <div className="flex justify-between text-[11px]"><span className="text-slate-300">{bar.label}</span><span className="font-mono text-slate-400">{bar.pct}%</span></div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div initial={{ width: "18%" }} animate={{ width: [`${bar.pct - 12}%`, `${bar.pct}%`, `${bar.pct - 6}%`] }} transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.35, ease: "easeInOut" }} className={`h-full rounded-full ${bar.color}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TriageRadarWidget() {
  return (
    <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#07090E] p-4">
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-orange-500/25 bg-[#0C0F16]">
        <div className="absolute h-12 w-12 rounded-full border border-white/[0.07]" />
        <div className="absolute h-5 w-5 rounded-full border border-orange-500/30" />
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }} className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(249,115,22,0.42) 0deg, transparent 70deg, transparent 360deg)" }} />
        <motion.span animate={{ scale: [1, 1.8, 1], opacity: [0.9, 0.2, 0.9] }} transition={{ duration: 1.8, repeat: Infinity }} className="absolute right-4 top-4 h-2 w-2 rounded-full bg-orange-400" />
        <Radio className="relative z-10 h-3.5 w-3.5 text-orange-400" />
      </div>
      <div className="flex-1 space-y-2 text-xs">
        <div className="flex items-center justify-between rounded-lg border border-orange-500/20 bg-orange-500/[0.07] px-2.5 py-1.5">
          <span className="font-medium text-orange-200">Contract SLA Due</span><span className="font-mono text-[10px] text-orange-400">P0</span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5">
          <span className="flex items-center gap-1.5 text-slate-300"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />Conflict Auto-Resolved</span><span className="font-mono text-[10px] text-slate-500">NOW</span>
        </div>
      </div>
    </div>
  );
}
