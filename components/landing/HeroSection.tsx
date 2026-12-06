"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, ArrowRight, CalendarDays, Check, Mail, Sparkles, Workflow } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import dynamic from "next/dynamic";
import { RevealSection, StaggerItem } from "@/components/MotionPrimitives";

const ExecutiveGlobeCanvas = dynamic(
  () => import("@/components/three/ExecutiveGlobeCanvas").then((module) => module.ExecutiveGlobeCanvas),
  { ssr: false, loading: () => <div className="neural-core-fallback absolute inset-0" aria-hidden="true" /> },
);

const tabs = [
  { label: "AI Command", icon: Sparkles, title: "Natural language execution", lines: ["Create a task for Q4 audit", "Schedule the vendor review", "Draft follow-up for Morgan"] },
  { label: "Workflow Automation", icon: Workflow, title: "WHEN → IF → THEN", lines: ["When meeting is booked", "If priority is high", "Create prep task + reminder"] },
  { label: "Executive Briefing", icon: CalendarDays, title: "Your day, ranked", lines: ["2 high-priority meetings", "4 deliverables at risk", "Recommended focus: 9:30 AM"] },
  { label: "Calendar Sync", icon: Mail, title: "Unified schedule", lines: ["09:30 Product review", "11:00 Vendor checkpoint", "14:30 Focus block"] },
] as const;

export function HeroSection() {
  const [active, setActive] = useState(0);
  const [demoError, setDemoError] = useState<string | null>(null);
  const { signInDemo } = useAuth();
  const router = useRouter();
  const Tab = tabs[active];

  return (
    <section
      className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-dot-grid px-5 pb-12 pt-12 sm:px-8 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20"
    >
      <div className="accent-spotlight pointer-events-none absolute inset-0 opacity-70" />

      <div className="relative z-10 mx-auto max-w-[1200px]">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
          <RevealSection className="relative z-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-orange-300 sm:text-[10px]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Executive operating system
            </div>
            <StaggerItem delay={0.04}>
              <h1 className="text-[clamp(2.8rem,4vw,3.55rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-[var(--text-primary)]">
                One assistant.
                <br />
                <span className="bg-gradient-to-r from-[#FDBA74] via-[#F97316] to-[#EA580C] bg-clip-text text-transparent">Every critical action.</span>
              </h1>
            </StaggerItem>
            <StaggerItem delay={0.09}>
              <p className="mt-5 max-w-[510px] text-sm leading-6 text-[var(--text-secondary)] sm:text-[15px]">
                Turn one request into tasks, briefings, reminders, and workflows—all in one private executive workspace.
              </p>
            </StaggerItem>
            <StaggerItem delay={0.14}>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/signup" className="inline-flex h-11 items-center gap-2 rounded-xl bg-orange-600 px-5 text-[12px] font-semibold text-white shadow-lg shadow-orange-600/20 transition-colors hover:bg-orange-500">
                  Launch Command Center <ArrowRight size={14} />
                </Link>
                <button
                  onClick={async () => {
                    setDemoError(null);
                    const result = await signInDemo();
                    if (result.error) {
                      setDemoError(result.error);
                      return;
                    }
                    router.push("/app");
                  }}
                  className="h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-[12px] font-semibold text-[var(--text-primary)] transition-colors hover:border-orange-500/40"
                >
                  Explore Live Demo
                </button>
              </div>
              {demoError && <p role="alert" className="mt-2 text-xs text-rose-400">{demoError}</p>}
            </StaggerItem>
          </RevealSection>

          <RevealSection className="relative min-h-[430px] sm:min-h-[470px]" delay={0.1}>
            <div className="absolute inset-x-0 top-[-7%] h-[88%]">
              <ExecutiveGlobeCanvas />
            </div>
            <div className="absolute left-0 top-[17%] z-10 rounded-xl border border-white/10 bg-[#0D0F14]/80 px-3 py-2 shadow-xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-[8px] font-semibold tracking-[0.1em] text-slate-200"><Activity size={11} className="text-emerald-400" /> SYSTEM READY</div>
              <div className="mt-1 font-mono text-[8px] text-slate-500">Approval gates active</div>
            </div>
            <div className="absolute bottom-0 left-0 z-10 w-[min(100%,390px)] overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D12]/90 p-2 shadow-[0_24px_70px_-38px_rgba(0,0,0,0.95)] backdrop-blur-xl">
              <div className="flex gap-1 overflow-x-auto border-b border-white/10 pb-2">
                {tabs.map((tab, index) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.label}
                      onClick={() => setActive(index)}
                      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[8px] font-semibold transition-colors ${active === index ? "bg-orange-500/15 text-orange-200" : "text-slate-500 hover:bg-white/[0.05] hover:text-slate-200"}`}
                    >
                      <Icon size={11} /> {tab.label}
                    </button>
                  );
                })}
              </div>
              <div className="px-2 pb-1 pt-2">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-100">{Tab.title}</span>
                  <span className="font-mono text-[7px] uppercase tracking-[0.12em] text-emerald-300">Preview</span>
                </div>
                {Tab.lines.slice(0, 2).map((line, index) => (
                  <div key={line} className="flex items-center gap-2 border-t border-white/[0.06] py-2 text-[9px] text-slate-300">
                    <span className="font-mono text-[8px] text-orange-300">0{index + 1}</span>{line}
                  </div>
                ))}
              </div>
            </div>
          </RevealSection>
        </div>
      </div>
    </section>
  );
}
