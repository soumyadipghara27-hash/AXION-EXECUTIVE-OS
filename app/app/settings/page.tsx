"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Bell, Check, Database, Link2, LogOut, RefreshCw, Server, Shield, Sparkles, User, Sun, Moon } from "lucide-react";
import { Badge, Card, Field, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";
import { getAssistantEngine } from "@/lib/ai";

type BackendTelemetry = {
  database: "connected" | "configured" | "unconfigured" | "unavailable";
  gemini: "configured" | "unconfigured";
  automation: "configured" | "unconfigured";
  checkedAt: string;
};

function formattedName(value: string | null | undefined) {
  const source = value?.trim().includes("@") ? value.trim().split("@")[0] : value?.trim();
  if (!source) return "";
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toLocaleUpperCase() + part.slice(1).toLocaleLowerCase())
    .join(" ");
}

export default function SettingsPage() {
  const { ws, updateProfile, resetDemo } = useWorkspace();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [density, setDensity] = useState<"comfortable"|"compact">(typeof document === "undefined" ? "comfortable" : (localStorage.getItem("a3.density") as "comfortable"|"compact") || "comfortable");
  const [aiEngine, setAiEngine] = useState<"gemini" | "simulated">("simulated");
  const [telemetry, setTelemetry] = useState<BackendTelemetry | null>(null);
  const [saved, setSaved] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: ws.profile.name,
    email: ws.profile.email,
    workStart: ws.profile.workStart,
    workEnd: ws.profile.workEnd,
  });

  const save = () => {
    updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  useEffect(() => {
    setForm((current) => ({
      ...current,
      name: formattedName(user?.name || ws.profile.name || user?.email),
      email: user?.email || ws.profile.email,
      workStart: ws.profile.workStart,
      workEnd: ws.profile.workEnd,
    }));
  }, [user?.id, user?.name, user?.email, ws.profile.name, ws.profile.email, ws.profile.workStart, ws.profile.workEnd]);

  useEffect(() => {
    let active = true;
    const refreshTelemetry = async () => {
      const [engine, supabase] = await Promise.all([
        getAssistantEngine(),
        process.env.NEXT_PUBLIC_STATIC_DEMO === "true"
          ? Promise.resolve({
              database: "unconfigured" as const,
              gemini: "unconfigured" as const,
              automation: "unconfigured" as const,
              checkedAt: new Date().toISOString(),
            })
          : (async () => {
          const client = (await import("@/lib/supabase")).getSupabaseBrowser();
          const { data } = client ? await client.auth.getSession() : { data: { session: null } };
          const response = await fetch("/api/system/telemetry", {
            cache: "no-store",
            headers: data.session?.access_token
              ? { Authorization: `Bearer ${data.session.access_token}` }
              : {},
          });
          if (!response.ok) throw new Error(`Telemetry request failed (${response.status}).`);
          return (await response.json()) as BackendTelemetry;
          })(),
      ]);
      if (active) {
        setAiEngine(engine);
        setTelemetry(supabase);
      }
    };
    void refreshTelemetry().catch((error) => {
      console.error("Unable to refresh system telemetry:", error);
      if (active) {
        setTelemetry({
          database: supabaseConfigured() ? "unavailable" : "unconfigured",
          gemini: aiEngine === "gemini" ? "configured" : "unconfigured",
          automation: "unconfigured",
          checkedAt: new Date().toISOString(),
        });
      }
    });
    const interval = window.setInterval(() => {
      void refreshTelemetry().catch((error) => {
        console.error("Unable to refresh system telemetry:", error);
        if (active) {
          setTelemetry({
            database: supabaseConfigured() ? "unavailable" : "unconfigured",
            gemini: aiEngine === "gemini" ? "configured" : "unconfigured",
            automation: "unconfigured",
            checkedAt: new Date().toISOString(),
          });
        }
      });
    }, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const integrations = [
    { name: "Google Calendar", detail: "Two-way sync for events and meetings", state: "Not connected" },
    { name: "Gmail", detail: "Read, search and draft replies", state: "Not connected" },
    { name: "Supabase", detail: supabaseConfigured() ? "Auth and Postgres configured" : "Not configured — running in demo mode", state: supabaseConfigured() ? "Connected" : "Demo" },
    { name: "AI provider", detail: aiEngine === "gemini" ? "Gemini 2.5 Flash · server configured" : "Deterministic demo engine active", state: aiEngine === "gemini" ? "Gemini" : "Simulated" },
  ];

  return (
    <div>
      <PageHead
        eyebrow="WORKSPACE CONTROL · PRIVATE"
        title="Your workspace, your rules."
        sub="Profile, integrations and notifications. Nothing here is shared with anyone else."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-[14px] font-semibold text-ink"><User size={15} className="text-brand" /> Profile</h2>
          <Field label="Full name"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={user?.mode === "supabase" ? "Account email" : "Email"}>
            <input
              className="input"
              value={form.email}
              readOnly={user?.mode === "supabase"}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Work starts"><input type="time" className="input" value={form.workStart} onChange={(e) => setForm({ ...form, workStart: e.target.value })} /></Field>
            <Field label="Work ends"><input type="time" className="input" value={form.workEnd} onChange={(e) => setForm({ ...form, workEnd: e.target.value })} /></Field>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={save} className="btn-primary !py-2 text-[12.5px]">Save changes</button>
            {saved && <span className="inline-flex items-center gap-1 text-[12px] text-ok"><Check size={13} /> Saved</span>}
          </div>
          <div className="mt-4 rounded-xl2 bg-bg/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            Signed in as <strong className="text-ink">{user?.email}</strong> ({user?.mode === "supabase" ? "Supabase account" : "demo session"}).
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-4 flex items-center gap-2 text-[14px] font-semibold text-ink">{theme === "dark" ? <Moon size={15} className="text-brand" /> : <Sun size={15} className="text-brand" />} Appearance</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["light","dark"] as const).map((mode) => (
                <button key={mode} onClick={() => { if (theme !== mode) toggleTheme(); }} className={cn("rounded-xl border px-3 py-2.5 text-[12px] font-medium capitalize", theme === mode ? "border-orange-500 bg-orange-500/10 text-orange-600" : "border-line text-muted")}>{mode === "light" ? <Sun size={13} className="mr-1 inline" /> : <Moon size={13} className="mr-1 inline" />}{mode}</button>
              ))}
            </div>
            <div className="mt-3 flex rounded-lg border border-line p-1">
              {(["comfortable","compact"] as const).map((mode) => <button key={mode} onClick={() => { setDensity(mode); localStorage.setItem("a3.density", mode); document.documentElement.dataset.density = mode; }} className={cn("flex-1 rounded-md px-2 py-1.5 text-[11.5px] capitalize", density === mode ? "bg-ink text-white" : "text-muted")}>{mode}</button>)}
            </div>
            <p className="mt-3 rounded-xl border border-line bg-bg/50 px-3 py-2 text-[11px] leading-relaxed text-muted">
              AI provider: {aiEngine === "gemini" ? "Gemini 2.5 Flash is configured on the server." : "SIMULATED DEMO. Configure GEMINI_API_KEY on the server to enable Gemini."}
            </p>
          </Card>
          <Card>
            <h2 className="mb-4 flex items-center gap-2 text-[14px] font-semibold text-ink"><Link2 size={15} className="text-brand" /> Integrations</h2>
            <div className="space-y-2">
              {integrations.map((i) => (
                <div key={i.name} className="flex items-center gap-3 rounded-xl2 border border-line px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-ink">{i.name}</div>
                    <div className="text-[11px] text-muted">{i.detail}</div>
                  </div>
                  <Badge tone={i.state === "Connected" ? "ok" : i.state === "Demo" ? "warn" : "neutral"}>{i.state}</Badge>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              External accounts are never faked. Where credentials are missing the app says so and uses a clearly
              labelled local adapter.
            </p>
          </Card>

          <Card>
            <h2 className="mb-4 flex items-center gap-2 text-[14px] font-semibold text-ink"><Bell size={15} className="text-brand" /> Notifications</h2>
            {([
              ["inApp", "In-app notifications", "Reminders and automation results inside Axion"],
              ["email", "Email notifications", "Requires a configured email provider"],
              ["push", "Push notifications", "Requires browser permission"],
            ] as const).map(([key, label, hint]) => {
              const on = ws.profile.notifications[key];
              return (
                <div key={key} className="mb-3 flex items-center gap-3 last:mb-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-ink">{label}</div>
                    <div className="text-[11px] text-muted">{hint}</div>
                  </div>
                  <button
                    onClick={() => updateProfile({ notifications: { ...ws.profile.notifications, [key]: !on } })}
                    className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line")}
                    aria-label={label}
                  >
                    <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
              );
            })}
          </Card>
        </div>

        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-[14px] font-semibold text-ink"><Shield size={15} className="text-brand" /> Privacy & data</h2>
          <ul className="space-y-2 text-[12px] leading-relaxed text-muted">
            <li>• Demo data is stored only in this browser.</li>
            <li>• AI memory is optional and editable in Notes &amp; Memory.</li>
            <li>• Every action is written to your activity timeline.</li>
            <li>• Secrets live in server-side environment variables only.</li>
          </ul>
        </Card>

        <Card>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                <Server size={15} className="text-brand" /> System &amp; Backend Telemetry
              </h2>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Live service checks · refreshes every 30 seconds
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 py-1 font-mono text-[9px] text-muted">
              <span className={cn("h-1.5 w-1.5 rounded-full", telemetry ? "bg-emerald-500" : "animate-pulse bg-amber-500")} />
              {telemetry ? "LIVE" : "CHECKING"}
            </span>
          </div>
          <div className="space-y-2">
            {([
              {
                key: "database",
                label: "Supabase Database",
                icon: Database,
                state: telemetry?.database ?? (supabaseConfigured() ? "configured" : "unconfigured"),
                text: telemetry?.database === "connected"
                  ? "Database connection verified"
                  : telemetry?.database === "unavailable"
                    ? "Configured, but the live database check failed"
                    : telemetry?.database === "configured"
                      ? "Credentials configured; waiting for an authenticated database check"
                      : "Not configured · browser demo storage active",
              },
              {
                key: "gemini",
                label: "Gemini 2.5 AI Engine",
                icon: Sparkles,
                state: telemetry?.gemini ?? (aiEngine === "gemini" ? "configured" : "unconfigured"),
                text: aiEngine === "gemini" ? "Server key detected · Gemini 2.5 Flash enabled" : "Server key missing · simulated assistant active",
              },
              {
                key: "automation",
                label: "Background Automation Bus",
                icon: Server,
                state: telemetry?.automation ?? "unconfigured",
                text: telemetry?.automation === "configured"
                  ? "Cron secret and service-role persistence configured"
                  : "Requires Supabase, service-role key, and CRON_SECRET",
              },
            ] as const).map((service) => {
              const status = !telemetry
                ? "Checking"
                : service.state === "connected"
                  ? "Connected"
                  : service.state === "configured"
                    ? "Ready"
                : service.state === "unavailable"
                  ? "Unavailable"
                  : "Demo";
              return (
                <div key={service.key} className="flex items-center gap-3 rounded-xl2 border border-line px-3 py-2.5">
                  <service.icon size={14} className="shrink-0 text-brand" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium text-ink">{service.label}</div>
                    <div className="text-[10.5px] text-muted">{service.text}</div>
                  </div>
                  <Badge tone={status === "Connected" ? "ok" : status === "Unavailable" ? "danger" : status === "Ready" ? "brand" : status === "Checking" ? "neutral" : "warn"}>{status}</Badge>
                </div>
              );
            })}
          </div>
          {telemetry?.checkedAt && (
            <p className="mt-3 text-right font-mono text-[9px] text-muted">
              CHECKED {new Date(telemetry.checkedAt).toLocaleTimeString()}
            </p>
          )}
        </Card>

        <Card className="rounded-2xl border border-rose-500/35 bg-rose-950/25 p-5">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-rose-400"><AlertTriangle size={15} /> Danger zone</h2>
          <p className="text-xs leading-relaxed text-rose-200/85">
            {user?.mode === "supabase"
              ? "Signing out ends your Supabase session. Your workspace data remains in your account."
              : "Resetting replaces this browser’s workspace with the original demo data. Signing out ends the current session."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {user?.mode !== "supabase" && <button onClick={resetDemo} className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-[var(--bg-surface)] px-3.5 py-2 text-[12px] font-semibold text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950/60"><RefreshCw size={13} /> Reset demo workspace</button>}
            <button onClick={async () => { const result = await signOut(); if (result.error) { setAuthError(result.error); return; } window.location.href = "/"; }} className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-500"><LogOut size={13} /> Sign out</button>
          </div>
          {authError && <p role="alert" className="mt-3 text-xs text-rose-300">{authError}</p>}
        </Card>

        {user?.mode === "demo" && <Card className="border-[#FDE68A] bg-[#FEF3C7]/40 dark:border-amber-500/30 dark:bg-amber-950/20">
          <h2 className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-[#92400E] dark:text-amber-400"><AlertTriangle size={15} /> Demo mode notice</h2>
          <p className="text-[12px] leading-relaxed text-[#92400E]/90 dark:text-amber-200/80">
            This workspace is pre-filled with simulated sample data for judging. Reminders, emails and calendar sync are
            handled inside the app — no external mailbox or calendar is connected, and no message is ever sent.
          </p>
        </Card>}
      </div>
    </div>
  );
}
