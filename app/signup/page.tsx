"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { DemoModeNotice } from "@/components/auth/DemoModeNotice";
import { useAuth } from "@/lib/auth";

export default function SignupPage() {
  const { signUp, signInDemo, configured } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("Use a password of at least 6 characters.");
    setBusy(true);
    const res = await signUp(name, email, password);
    setBusy(false);
    if (res.error) return setError(res.error);
    if (res.needsEmailConfirmation) {
      setNotice(res.message || "Check your email to confirm your account, then sign in.");
      return;
    }
    router.push("/onboarding");
  };

  return (
    <AuthShell
      title={<>Set up your Axion Executive OS</>}
      sub="Your private chief of staff—ready in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-orange-300 hover:text-orange-200">
            Sign in
          </Link>
        </>
      }
    >
      {!configured && (
        <DemoModeNotice message="No Supabase keys are configured. Your account is stored in this browser only." />
      )}
      {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[12.5px] text-emerald-100">{notice}</div>}

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Full name</span>
          <input
            className="w-full rounded-xl border border-white/10 bg-[#07090F] px-3.5 py-3 text-[13.5px] text-white placeholder:text-slate-500 transition-colors focus:border-orange-500/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            autoComplete="name"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Work email</span>
          <input
            className="w-full rounded-xl border border-white/10 bg-[#07090F] px-3.5 py-3 text-[13.5px] text-white placeholder:text-slate-500 transition-colors focus:border-orange-500/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Password</span>
          <input
            className="w-full rounded-xl border border-white/10 bg-[#07090F] px-3.5 py-3 text-[13.5px] text-white placeholder:text-slate-500 transition-colors focus:border-orange-500/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete="new-password"
          />
        </label>

        {error && <div role="alert" className="rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-200">{error}</div>}

        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-[13px] font-semibold text-white shadow-lg shadow-orange-950/30 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300">
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {busy ? "Creating…" : "Create my workspace"}
        </button>
      </form>

      <button
        onClick={async () => {
          const result = await signInDemo();
          if (result.error) {
            setError(result.error);
            return;
          }
          router.push("/app");
        }}
        className="mt-3 w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-[13px] font-semibold text-slate-200 transition-colors hover:border-orange-500/35 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      >
        Explore Live Demo
      </button>

      <p className="mt-4 text-center text-[11.5px] leading-relaxed text-slate-500">
        By continuing you agree that demo data is simulated and stored locally.
      </p>
    </AuthShell>
  );
}
