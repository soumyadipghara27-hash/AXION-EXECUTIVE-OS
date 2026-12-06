"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Mic,
  Mail,
  Calendar,
  Activity,
  CheckSquare,
  Clock,
  FileText,
  ShieldCheck,
  Zap,
  Cpu,
} from "lucide-react";

const LANES = [
  {
    id: 0,
    input: { title: "Executive Voice", sub: "Natural language capture", icon: Mic },
    output: { title: "Tasks Dispatched", sub: "SLA & priority assigned", icon: CheckSquare },
    packet: "PARSE → TASK [P0] · Q4 Board Audit",
    latency: "34 ms",
    yPos: 54,
  },
  {
    id: 1,
    input: { title: "Executive Inbox", sub: "Thread intent extraction", icon: Mail },
    output: { title: "Approval Gate", sub: "Draft held for sign-off", icon: ShieldCheck },
    packet: "DRAFT → REPLY · Investor Update",
    latency: "41 ms",
    yPos: 148,
  },
  {
    id: 2,
    input: { title: "Board Calendar", sub: "Conflict & prep detection", icon: Calendar },
    output: { title: "Meetings Booked", sub: "Agenda & brief synced", icon: Clock },
    packet: "SYNC → CONFLICT RESOLVED · 14:00",
    latency: "29 ms",
    yPos: 242,
  },
  {
    id: 3,
    input: { title: "Ops Telemetry", sub: "Cross-workspace signals", icon: Activity },
    output: { title: "Briefing Compiled", sub: "Daily ranked execution", icon: FileText },
    packet: "RANK → 3 RISKS · 07:00 BRIEF",
    latency: "38 ms",
    yPos: 336,
  },
];

export function ElectroTransportPipeline() {
  const [activeLane, setActiveLane] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveLane((prev) => (prev + 1) % LANES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0B0D13]/90 p-5 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-500" />
          </span>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-400">
            Electro-Transport Automation Bus
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
          <span className="rounded-md border border-orange-500/20 bg-orange-500/10 px-2.5 py-1 text-orange-300">
            {LANES[activeLane].packet}
          </span>
          <span className="hidden text-emerald-400 sm:inline">⚡ {LANES[activeLane].latency}</span>
        </div>
      </div>

      <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="relative z-10 flex flex-col gap-3 lg:col-span-4">
          {LANES.map((lane) => {
            const Icon = lane.input.icon;
            const isActive = activeLane === lane.id;
            return (
              <button
                key={lane.id}
                type="button"
                onClick={() => setActiveLane(lane.id)}
                className={`group flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all duration-300 ${
                  isActive
                    ? "border-orange-500/50 bg-orange-500/[0.08] shadow-[0_0_30px_-10px_rgba(249,115,22,0.45)]"
                    : "border-white/[0.06] bg-white/[0.02] hover:border-white/15"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${isActive ? "border-orange-400/40 bg-orange-500/20 text-orange-300" : "border-white/10 bg-white/[0.04] text-slate-400"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{lane.input.title}</div>
                    <div className="text-xs text-slate-400">{lane.input.sub}</div>
                  </div>
                </div>
                <span className={`h-2 w-2 rounded-full transition-all ${isActive ? "bg-orange-400 shadow-[0_0_10px_#fb923c]" : "bg-slate-700"}`} />
              </button>
            );
          })}
        </div>

        <div className="relative flex h-[220px] items-center justify-center lg:col-span-4 lg:h-[390px]">
          <svg viewBox="0 0 360 390" className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block" fill="none">
            <defs>
              <linearGradient id="electroGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#EA580C" stopOpacity="0.1" />
                <stop offset="50%" stopColor="#FDBA74" stopOpacity="1" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0.1" />
              </linearGradient>
              <filter id="neonGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            {LANES.map((lane) => {
              const isActive = activeLane === lane.id;
              const leftPath = `M 0 ${lane.yPos} C 75 ${lane.yPos}, 95 195, 180 195`;
              const rightPath = `M 180 195 C 265 195, 285 ${lane.yPos}, 360 ${lane.yPos}`;
              return (
                <g key={lane.id}>
                  <path d={leftPath} stroke={isActive ? "rgba(249,115,22,0.55)" : "rgba(255,255,255,0.09)"} strokeWidth={isActive ? 2 : 1.25} />
                  <path d={rightPath} stroke={isActive ? "rgba(249,115,22,0.55)" : "rgba(255,255,255,0.09)"} strokeWidth={isActive ? 2 : 1.25} />
                  <motion.path d={leftPath} stroke="url(#electroGrad)" strokeWidth={isActive ? 3.2 : 1.8} strokeLinecap="round" filter="url(#neonGlow)" initial={{ pathLength: 0.22, pathOffset: 0 }} animate={{ pathOffset: [0, 1] }} transition={{ duration: isActive ? 1.1 : 2.4, repeat: Infinity, ease: "linear", delay: lane.id * 0.25 }} />
                  <motion.path d={rightPath} stroke="url(#electroGrad)" strokeWidth={isActive ? 3.2 : 1.8} strokeLinecap="round" filter="url(#neonGlow)" initial={{ pathLength: 0.22, pathOffset: 0 }} animate={{ pathOffset: [0, 1] }} transition={{ duration: isActive ? 1.1 : 2.4, repeat: Infinity, ease: "linear", delay: lane.id * 0.25 + 0.55 }} />
                </g>
              );
            })}
          </svg>

          <div className="relative z-10 flex h-36 w-36 items-center justify-center">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }} className="absolute inset-0 rounded-full border border-dashed border-orange-500/40" />
            <motion.div animate={{ rotate: -360 }} transition={{ duration: 12, repeat: Infinity, ease: "linear" }} className="absolute inset-3 rounded-full border border-orange-400/25" />
            <div className="relative flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-orange-500/45 bg-gradient-to-b from-[#1E1510] to-[#0B0C11] shadow-[0_0_50px_-8px_rgba(249,115,22,0.7)]">
              <Cpu className="h-6 w-6 text-orange-400" />
              <span className="mt-1 font-mono text-xs font-bold tracking-wider text-white">AXION CORE</span>
              <span className="mt-0.5 flex items-center gap-1 font-mono text-[9px] text-orange-300"><Zap className="h-2.5 w-2.5" /> ROUTING</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-3 lg:col-span-4">
          {LANES.map((lane) => {
            const Icon = lane.output.icon;
            const isActive = activeLane === lane.id;
            return (
              <button key={lane.id} type="button" onClick={() => setActiveLane(lane.id)} className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all duration-300 ${isActive ? "border-emerald-500/40 bg-emerald-500/[0.06] shadow-[0_0_28px_-10px_rgba(16,185,129,0.35)]" : "border-white/[0.06] bg-white/[0.02] hover:border-white/15"}`}>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${isActive ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300" : "border-white/10 bg-white/[0.04] text-slate-400"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{lane.output.title}</div>
                    <div className="text-xs text-slate-400">{lane.output.sub}</div>
                  </div>
                </div>
                <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${isActive ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-slate-500"}`}>{isActive ? "LIVE" : "READY"}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
