"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Check, LockKeyhole, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AuthAmbientCanvas } from "@/components/auth/AuthAmbientCanvas";

const ExecutiveGlobeCanvas = dynamic(
  () => import("@/components/three/ExecutiveGlobeCanvas").then((module) => module.ExecutiveGlobeCanvas),
  { ssr: false, loading: () => <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_48%,rgba(249,115,22,0.18),transparent_58%)]" aria-hidden="true" /> },
);

export function AuthShell({
  title,
  sub,
  children,
  footer,
}: {
  title: React.ReactNode;
  sub: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-[#06070B] text-white lg:h-screen lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden">
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#06070B] px-6 py-10 lg:h-screen lg:min-h-0 lg:py-6">
        <AuthAmbientCanvas />
        <div className="relative z-10 mx-auto w-full max-w-[440px]">
          <div className="rounded-3xl border border-white/10 bg-[#0B0D14]/[0.88] p-8 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
            <header className="mb-7">
              <Link href="/" className="mb-7 inline-flex w-fit">
                <BrandLogo size="md" />
              </Link>
              <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[36px]">{title}</h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">{sub}</p>
            </header>
            {children}
            {footer && <div className="mt-4 text-center text-[13px] text-slate-400">{footer}</div>}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-slate-500">
            <span>Encrypted</span><span className="text-orange-500/60">·</span>
            <span>Isolated</span><span className="text-orange-500/60">·</span>
            <span>Approval-Gated</span>
          </div>
        </div>
      </div>

      <div className="relative hidden min-h-screen overflow-hidden border-l border-white/10 bg-[#07080D] lg:h-screen lg:min-h-0 lg:block">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_76%_44%,rgba(249,115,22,0.12),transparent_52%)]" />
        <ExecutiveGlobeCanvas variant="auth" className="pointer-events-none absolute inset-0 opacity-90" />
        <div className="relative z-10 flex min-h-screen flex-col justify-start px-8 py-14 sm:px-12">
          <div className="w-full max-w-[500px]">
            <div className="mb-6 flex flex-wrap gap-2">
              <div className="flex items-center gap-2 rounded-full border border-orange-500/25 bg-[#101115]/80 px-3 py-1.5 font-mono text-[9px] font-semibold tracking-[0.14em] text-orange-200 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5 text-orange-300" />
                AXION NEURAL CORE
              </div>
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#101115]/80 px-3 py-1.5 font-mono text-[9px] font-semibold tracking-[0.14em] text-slate-300 backdrop-blur">
                <LockKeyhole className="h-3.5 w-3.5 text-emerald-300" />
                AES-256 · RLS ISOLATED
              </div>
            </div>
            <p className="max-w-md text-[26px] font-semibold leading-snug tracking-[-0.025em] text-white sm:text-[30px]">
              “A calmer command center for the decisions that move your business.”
            </p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {[
                "Organizes work across one private workspace",
                "Prepares briefings, tasks and reminders",
                "Keeps external actions under your approval",
                "Records activity for clear accountability",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#101115]/65 p-3 text-[12px] leading-relaxed text-slate-200 backdrop-blur-sm">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-orange-300">
                    <Check size={11} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
