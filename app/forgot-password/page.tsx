"use client";

import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await resetPassword(email);
    setNote(result.error || result.message || "Unable to send a password reset email.");
    setSent(true);
  };

  return (
    <AuthShell
      title={<>Reset your <em className="italic text-brand">password.</em></>}
      sub="We will send a secure reset link to your email."
      footer={
        <Link href="/login" className="font-semibold text-brand hover:text-brand-deep">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="rounded-xl2 border border-line bg-card p-5">
          <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-ok">
            <MailCheck size={18} />
          </span>
          <p className="text-[13.5px] leading-relaxed text-ink">{note}</p>
          <p className="mt-2 text-[12px] text-muted">
            {supabaseConfigured()
              ? "Check your spam folder if it does not arrive in a minute."
              : "Configured deployments send a real link."}
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <button className="btn-primary w-full" type="submit">
            Send reset link
          </button>
        </form>
      )}
    </AuthShell>
  );
}
