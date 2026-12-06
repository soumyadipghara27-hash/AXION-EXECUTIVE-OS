"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { DemoModeNotice } from "@/components/auth/DemoModeNotice";
import { useAuth } from "@/lib/auth";

function LoginForm() {
  const { signIn, signInDemo, configured } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (res.error) return setError(res.error);
    router.push(next);
  };

  return (
    <AuthShell
      title={<>Welcome back to Axion</>}
      sub="Your private chief of staff—ready in seconds."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="font-semibold text-orange-300 hover:text-orange-200">
            Create an account
          </Link>
        </>
      }
    >
      {!configured && (
        <DemoModeNotice message="Supabase keys are not configured. Sign in with any email and a password of 6+ characters; nothing is sent anywhere." />
      )}

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Email</span>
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
          <span className="relative block">
            <input
              className="w-full rounded-xl border border-white/10 bg-[#07090F] px-3.5 py-3 pr-12 text-[13.5px] text-white placeholder:text-slate-500 transition-colors focus:border-orange-500/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-2 inline-flex w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>

        <div className="flex items-center justify-between text-[12.5px]">
          <label className="flex items-center gap-2 text-[12px] text-slate-400">
            <input type="checkbox" className="accent-[#FF6500]" defaultChecked /> Remember me
          </label>
          <Link href="/forgot-password" className="font-semibold text-orange-300 hover:text-orange-200">
            Forgot password?
          </Link>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-200">{error}</div>}

        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-[13px] font-semibold text-white shadow-lg shadow-orange-950/30 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300">
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] uppercase tracking-[0.1em] text-slate-500">or</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <button
        onClick={async () => {
          const result = await signInDemo();
          if (result.error) {
            setError(result.error);
            return;
          }
          router.push("/app");
        }}
        className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-[13px] font-semibold text-slate-200 transition-colors hover:border-orange-500/35 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      >
        Explore Live Demo
      </button>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#06070B] text-sm text-slate-400">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
