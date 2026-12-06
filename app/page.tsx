"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Command, EyeOff, Layers, Lock, Play, Shield, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { InteractiveDotField } from "@/components/landing/InteractiveDotField";
import { ElectroTransportPipeline } from "@/components/landing/ElectroTransportPipeline";
import { BriefingScannerWidget, CommandParserWidget, ElectroWorkflowWidget, TriageRadarWidget } from "@/components/landing/BentoMicroAnimations";

const ExecutiveGlobeCanvas = dynamic(
  () => import("@/components/three/ExecutiveGlobeCanvas").then((mod) => mod.ExecutiveGlobeCanvas),
  { ssr: false }
);

const HERO_PRESETS = [
  { label: "Board Prep", cmd: "Schedule Q4 review tomorrow at 10 AM and compile briefing", result: "Calendar reserved · Briefing drafted · Approval queued" },
  { label: "Triage Inbox", cmd: "Summarize urgent partner threads and draft replies", result: "3 VIP threads distilled · 3 drafts saved (never auto-sent)" },
  { label: "Automate Ops", cmd: "Trigger daily 7 AM risk briefing across tasks and deadlines", result: "Automation active · Electro-bus connected · Logged" },
];

const OPERATING_STAGES = [
  { step: "01", title: "Capture", summary: "Speak or type one directive—Axion ingests tasks, dates, owners, and context automatically.", detail: "Direct natural-language intake replaces manual entry across 6 fragmented apps.", metric: "Intake Latency: 28ms" },
  { step: "02", title: "Prioritize", summary: "Deadlines, VIP meetings, and SLA risks are scored into a clear ranked execution order.", detail: "Every morning begins with what actually moves the company forward—not inbox noise.", metric: "Signal Accuracy: 99.4%" },
  { step: "03", title: "Prepare", summary: "Drafts replies, builds meeting agendas, and chains recurring workflows ahead of time.", detail: "Your staff finishes the 80% groundwork before you even open the room.", metric: "Prep Time Saved: 14h / wk" },
  { step: "04", title: "Approve", summary: "Zero blind actions—external emails and invites pause at an explicit executive checkpoint.", detail: "Full row-level isolation and an immutable audit log on every single mutation.", metric: "Unauthorized Sends: 0" },
];

export default function LandingPage() {
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const directiveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setActiveStage((prev) => (prev + 1) % OPERATING_STAGES.length), 4000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => {
    if (directiveTimeout.current) clearTimeout(directiveTimeout.current);
  }, []);

  const showDirective = (index: number) => {
    if (directiveTimeout.current) clearTimeout(directiveTimeout.current);
    setSelectedPreset(index);
    directiveTimeout.current = setTimeout(() => {
      setSelectedPreset(null);
      directiveTimeout.current = null;
    }, 60_000);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#06070B] text-slate-100 selection:bg-orange-500/30 selection:text-orange-100">
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#06070B]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link className="transition-opacity hover:opacity-90" href="/"><BrandLogo showTagline size="md" /></Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#automation" className="transition-colors hover:text-white">Electro-Engine</a>
            <a href="#capabilities" className="transition-colors hover:text-white">Capabilities</a>
            <a href="#architecture" className="transition-colors hover:text-white">Architecture</a>
            <a href="#security" className="transition-colors hover:text-white">Security</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white" href="/login">Sign in</Link>
            <Link className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(249,115,22,0.65)] transition-all hover:brightness-110" href="/app">Open Workspace<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </header>

      <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
        <InteractiveDotField radius={195} spacing={30} />
        <div className="pointer-events-none absolute -top-32 right-0 h-[560px] w-[560px] rounded-full bg-orange-600/[0.09] blur-[140px]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:pb-28 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="inline-flex items-center gap-2.5 rounded-full border border-orange-500/25 bg-orange-500/[0.08] px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-300">Private Executive Operating System</span>
              </motion.div>
              <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }} className="mt-6 text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-white sm:text-5xl lg:text-[62px]">
                Command every move.<span className="mt-1 block bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">Automate the rest.</span>
              </motion.h1>
              <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.16 }} className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                One private command center that turns a single directive into scheduled meetings, prioritized tasks, executive briefings, and audited workflows—with zero app switching and full approval control.
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.24 }} className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_34px_-10px_rgba(249,115,22,0.75)] transition-all hover:-translate-y-0.5 hover:brightness-110" href="/app">Launch Command Center<ArrowRight className="h-4 w-4" /></Link>
                <Link className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-orange-500/40 hover:bg-white/[0.08]" href="/login"><Play className="h-3.5 w-3.5 text-orange-400" />Explore Live Demo</Link>
              </motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.36 }} className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
                <div><div className="font-mono text-xl font-bold text-white sm:text-2xl">6 → 1</div><div className="mt-0.5 text-xs text-slate-400">Apps unified into Axion</div></div>
                <div><div className="font-mono text-xl font-bold text-white sm:text-2xl">100%</div><div className="mt-0.5 text-xs text-slate-400">Approval-gated actions</div></div>
                <div><div className="font-mono text-xl font-bold text-orange-400 sm:text-2xl">&lt; 45ms</div><div className="mt-0.5 text-xs text-slate-400">Intent-to-tool routing</div></div>
              </motion.div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[8%] inset-y-[5%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(234,88,12,0.2)_0%,rgba(249,115,22,0.08)_38%,transparent_72%)] blur-3xl"
                />
                <div className="relative h-[400px] w-full sm:h-[460px]">
                  <ExecutiveGlobeCanvas variant="hero" />
                </div>
                <div className="relative z-10 mx-auto -mt-1 flex w-fit max-w-full items-center gap-2 rounded-2xl border border-white/10 bg-[#0B0D13]/75 p-2 shadow-[0_12px_40px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl">
                  <span className="hidden items-center gap-1.5 px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400 sm:inline-flex">
                    <Command className="h-3 w-3 text-orange-400" />
                    Directive
                  </span>
                  <div className="flex items-center gap-1">
                    {HERO_PRESETS.map((preset, i) => (
                      <button
                        key={preset.label}
                        type="button"
                        aria-pressed={selectedPreset === i}
                        aria-label={`${preset.label}: ${preset.cmd}`}
                        onClick={() => showDirective(i)}
                        className={`whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-medium transition-all sm:text-[11px] ${
                          selectedPreset === i
                            ? "bg-orange-500/20 text-orange-200 ring-1 ring-orange-500/35"
                            : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <AnimatePresence>
                  {selectedPreset !== null && (
                    <motion.div
                      key={selectedPreset}
                      initial={{ opacity: 0, y: 8, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={{ opacity: 0, y: -6, height: 0 }}
                      transition={{ duration: 0.24 }}
                      className="relative z-10 mx-auto mt-3 max-w-[92%] overflow-hidden rounded-xl border border-white/10 bg-[#0B0D13]/80 px-4 py-3 shadow-xl backdrop-blur-xl"
                      role="status"
                      aria-live="polite"
                    >
                      <p className="text-xs font-medium leading-relaxed text-white">
                        “{HERO_PRESETS[selectedPreset].cmd}”
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 font-mono text-[10px] leading-relaxed text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        {HERO_PRESETS[selectedPreset].result}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="automation" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="mb-10 max-w-2xl"><span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-400">Autonomous Signal Routing</span><h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Every signal routed at machine speed.</h2><p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">Watch how Axion transforms incoming voice notes, executive emails, calendar shifts, and operational alerts into finished outcomes without manual coordination.</p></div>
        <ElectroTransportPipeline />
      </section>

      <section id="capabilities" className="relative border-y border-white/[0.06] bg-[#080A10]/70 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div className="max-w-2xl"><span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-400">The Executive Suite</span><h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Built for speed, clarity, and total command.</h2></div><Link className="inline-flex items-center gap-2 text-sm font-semibold text-orange-400 transition-colors hover:text-orange-300" href="/app">Inspect live workspace<ArrowRight className="h-4 w-4" /></Link></div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="group rounded-3xl border border-white/[0.08] bg-[#0B0D14] p-6 transition-all duration-300 hover:border-orange-500/35 lg:col-span-7"><div className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/25 bg-orange-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-orange-300"><Sparkles className="h-3 w-3" />01 · COMMAND</span><Link className="text-xs font-medium text-slate-400 transition-colors group-hover:text-orange-400" href="/app/assistant">Open Assistant →</Link></div><h3 className="mt-4 text-xl font-semibold text-white">Natural-Language Executive Command</h3><p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">Speak or type a single sentence—Axion extracts dates, owners, and urgency, then executes real database actions across your entire workspace.</p><CommandParserWidget /></div>
            <div className="group rounded-3xl border border-white/[0.08] bg-[#0B0D14] p-6 transition-all duration-300 hover:border-orange-500/35 lg:col-span-5"><div className="flex items-center justify-between"><span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-300">02 · WORKFLOWS</span><Link className="text-xs font-medium text-slate-400 transition-colors group-hover:text-orange-400" href="/app/automations">Open Automations →</Link></div><h3 className="mt-4 text-xl font-semibold text-white">Autonomous Electro-Pipelines</h3><p className="mt-2 text-sm leading-relaxed text-slate-400">Connect triggers, conditions, and actions once—Axion runs prep, follow-ups, and alerts automatically around the clock.</p><ElectroWorkflowWidget /></div>
            <div className="group rounded-3xl border border-white/[0.08] bg-[#0B0D14] p-6 transition-all duration-300 hover:border-orange-500/35 lg:col-span-5"><div className="flex items-center justify-between"><span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-300">03 · INTELLIGENCE</span><Link className="text-xs font-medium text-slate-400 transition-colors group-hover:text-orange-400" href="/app/briefing">View Briefing →</Link></div><h3 className="mt-4 text-xl font-semibold text-white">Morning Executive Briefing</h3><p className="mt-2 text-sm leading-relaxed text-slate-400">Start each day with a ranked digest of meetings, high-leverage priorities, and hidden risks—with clear reasoning attached.</p><BriefingScannerWidget /></div>
            <div className="group rounded-3xl border border-white/[0.08] bg-[#0B0D14] p-6 transition-all duration-300 hover:border-orange-500/35 lg:col-span-7"><div className="flex items-center justify-between"><span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-300">04 · TRIAGE RADAR</span><Link className="text-xs font-medium text-slate-400 transition-colors group-hover:text-orange-400" href="/app/tasks">Open Task Board →</Link></div><h3 className="mt-4 text-xl font-semibold text-white">Zero-Latency Risk & Conflict Triage</h3><p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">Continuously scans your calendar, deadlines, and SLA commitments to surface bottlenecks before they disrupt your day.</p><TriageRadarWidget /></div>
          </div>
        </div>
      </section>

      <section id="architecture" className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5"><span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-400">Enterprise Architecture</span><h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Designed for clarity. Built around your control.</h2><p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">Every operational cycle follows four deterministic checkpoints—giving you the leverage of a dedicated chief of staff with zero black-box surprises.</p><div className="mt-8 rounded-2xl border border-orange-500/25 bg-orange-500/[0.05] p-5"><div className="flex items-center justify-between font-mono text-[11px] text-orange-300"><span>STAGE {OPERATING_STAGES[activeStage].step} ACTIVE</span><span>{OPERATING_STAGES[activeStage].metric}</span></div><p className="mt-2.5 text-sm leading-relaxed text-slate-200">{OPERATING_STAGES[activeStage].detail}</p></div></div>
          <div className="space-y-3 lg:col-span-7">{OPERATING_STAGES.map((item, idx) => { const isActive = activeStage === idx; return <button key={item.step} type="button" onClick={() => setActiveStage(idx)} className={`relative w-full overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ${isActive ? "border-orange-500/50 bg-[#10131D] shadow-[0_14px_40px_-20px_rgba(249,115,22,0.5)]" : "border-white/[0.07] bg-[#0B0D14]/70 hover:border-white/15"}`}><div className="flex items-start gap-4"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold transition-colors ${isActive ? "bg-orange-500 text-white" : "border border-white/10 bg-white/[0.03] text-slate-400"}`}>{item.step}</span><div className="flex-1"><div className="flex items-center justify-between"><h3 className="text-base font-semibold text-white">{item.title}</h3>{isActive && <span className="font-mono text-[10px] uppercase tracking-widest text-orange-400">Executing ●</span>}</div><p className="mt-1 text-sm text-slate-400">{item.summary}</p></div></div>{isActive && <motion.div key={`bar-${activeStage}`} initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 4, ease: "linear" }} className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-orange-500 to-amber-300" />}</button>; })}</div>
        </div>
      </section>

      <section id="security" className="relative overflow-hidden border-t border-white/[0.06] bg-[#080A10] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="text-center"><span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-400">Security & Governance</span><h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Private by architecture. Trusted at scale.</h2></div>
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[{ icon: Shield, title: "Row-Level Security", desc: "Every table is cryptographically isolated to your authenticated workspace identity." }, { icon: Lock, title: "Explicit Approval Gates", desc: "External emails and calendar invitations never leave the system without your sign-off." }, { icon: EyeOff, title: "Zero Model Training", desc: "Your private notes, memory, and executive communications remain strictly yours." }].map((card) => { const Icon = card.icon; return <div key={card.title} className="rounded-2xl border border-white/[0.07] bg-[#0C0F17] p-6 transition-colors hover:border-orange-500/30"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-500/25 bg-orange-500/10 text-orange-400"><Icon className="h-5 w-5" /></div><h3 className="mt-4 text-base font-semibold text-white">{card.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-400">{card.desc}</p></div>; })}
          </div>
          <div className="relative mt-16 overflow-hidden rounded-3xl border border-orange-500/25 bg-gradient-to-br from-[#16100C] via-[#0B0D14] to-[#0B0D14] p-8 text-center sm:p-12">
            <div className="mx-auto max-w-2xl"><div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 font-mono text-[10.5px] uppercase tracking-widest text-orange-300"><Layers className="h-3.5 w-3.5" />Ready for deployment</div><h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">Step into your private command center.</h2><p className="mt-3 text-sm text-slate-300 sm:text-base">Experience live AI task execution, automated pipelines, and daily briefings in seconds—no setup friction.</p><div className="mt-7 flex flex-wrap items-center justify-center gap-3.5"><Link className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_-8px_rgba(249,115,22,0.75)] transition-all hover:brightness-110" href="/app">Open Command Center<ArrowRight className="h-4 w-4" /></Link><Link className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white/30" href="/signup">Create Workspace</Link></div></div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] bg-[#06070B] py-10"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-8"><BrandLogo showTagline={false} size="sm" /><p className="text-xs text-slate-500">© 2026 Axion Executive OS. Private command infrastructure for high-leverage work.</p><div className="flex items-center gap-5 text-xs font-medium text-slate-400"><Link className="hover:text-white" href="/login">Sign in</Link><Link className="text-orange-400 hover:text-orange-300" href="/app">Workspace →</Link></div></div></footer>
    </div>
  );
}
