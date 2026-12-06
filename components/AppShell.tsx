"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Activity, Bell, CalendarDays, CheckSquare, LayoutGrid, LogOut, Mail, Menu, Moon, Search, Settings, Sparkles, Sun, Workflow, X, BookOpen, Video, ChevronLeft, ChevronRight, Command } from "lucide-react";
import { cn, greeting, initials } from "@/lib/utils";
import { useWorkspace } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/components/ThemeProvider";
import { CommandPalette } from "@/components/CommandPalette";
import { motion, useReducedMotion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { InteractiveDotField } from "@/components/landing/InteractiveDotField";

const NAV = [
  { group: "Workspace", items: [["/app","Overview",LayoutGrid],["/app/assistant","AI Assistant",Sparkles],["/app/briefing","Daily Briefing",Sun]] },
  { group: "Plan", items: [["/app/tasks","My Tasks",CheckSquare],["/app/calendar","Calendar",CalendarDays],["/app/meetings","Meetings",Video],["/app/reminders","Reminders",Bell]] },
  { group: "Inbox", items: [["/app/emails","Emails",Mail],["/app/notes","Notes & Memory",BookOpen]] },
  { group: "Automate", items: [["/app/automations","Automations",Workflow],["/app/activity","Activity",Activity]] },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ws, ready: workspaceReady, persistenceError, updateProfile } = useWorkspace();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [palette, setPalette] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUserId = useRef<string | null>(null);
  const [clockNow, setClockNow] = useState<Date | null>(null);
  const displayName = user?.name || ws.profile.name;
  const workspaceTimeZone = ws.profile.timezone.split(/\s+/)[0] || Intl.DateTimeFormat().resolvedOptions().timeZone;

  const handleSignOut = async () => {
    const result = await signOut();
    if (result.error) {
      setAuthError(result.error);
      return;
    }
    router.push("/");
  };

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    const updateClock = () => setClockNow(new Date());
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, []);
  useEffect(() => {
    if (!workspaceReady || !user || syncedUserId.current === user.id) return;
    syncedUserId.current = user.id;
    if (user.mode === "supabase") return;
    if (ws.profile.name !== user.name || ws.profile.email !== user.email) {
      updateProfile({ name: user.name, email: user.email });
    }
  }, [updateProfile, user, workspaceReady, ws.profile.email, ws.profile.name]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(true); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const due = ws.reminders.filter((r) => !r.dismissed && new Date(r.dueAt).getTime() <= Date.now() + 3600000);
  const overdue = ws.tasks.filter((t) => t.status !== "done" && t.dueAt && new Date(t.dueAt) < new Date());

  const sidebar = (
    <div className="workspace-sidebar flex h-full flex-col">
      <div className="flex h-[68px] items-center border-b border-[var(--border-subtle)] px-4">
        <Link href="/app" className={cn("flex items-center overflow-hidden", collapsed ? "w-8" : "w-full")}>
          <BrandLogo size="sm" showTagline={!collapsed} />
        </Link>
      </div>
      <nav className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((section) => (
          <div key={section.group} className="mb-5">
            {!collapsed && <div className="mb-1.5 px-2 text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">{section.group}</div>}
            {section.items.map(([href,label,Icon]) => {
              const active = pathname === href;
              return (
                <Link key={href} href={href} title={collapsed ? label : undefined} className={cn("relative mb-1 flex h-10 items-center gap-3 rounded-lg px-2.5 text-[12.5px] font-medium", active ? "workspace-nav-active" : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]")}>
                  {active && <motion.span layoutId="active-sidebar-pill" className="absolute left-0 h-5 w-0.5 rounded-r-full bg-orange-500" transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
                  <Icon size={16} className="shrink-0" />
                  {!collapsed && <span className="flex-1">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-[var(--border-subtle)] p-3">
        <Link href="/app/settings" className="mb-2 flex h-10 items-center gap-3 rounded-xl px-2.5 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"><Settings size={16} /> {!collapsed && "Settings"}</Link>
        <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-surface-muted)] p-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[10px] font-bold text-white">{initials(user?.name || ws.profile.name)}</span>
          {!collapsed && <><div className="min-w-0 flex-1"><div className="truncate text-[11.5px] font-semibold text-[var(--text-primary)]">{user?.name || ws.profile.name}</div><div className="truncate text-[9.5px] text-[var(--text-muted)]">{user?.email}</div></div><button onClick={handleSignOut} className="text-[var(--text-muted)]" title="Sign out"><LogOut size={14} /></button></>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="workspace-canvas relative isolate min-h-screen">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-30">
        <InteractiveDotField spacing={36} radius={150} />
      </div>
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden border-r border-[var(--border-subtle)] lg:block", collapsed ? "w-[68px]" : "w-[236px]")}>{sidebar}</aside>
      {drawer && <div className="fixed inset-0 z-50 lg:hidden"><button className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" onClick={() => setDrawer(false)} aria-label="Close drawer" /><div className="absolute inset-y-0 left-0 w-[272px] border-r border-[var(--border-subtle)] shadow-[var(--shadow-elevated)]">{sidebar}<button className="absolute right-3 top-4 rounded-lg p-1 text-[var(--text-muted)]" onClick={() => setDrawer(false)}><X size={17} /></button></div></div>}
      <div className={cn("relative z-10", collapsed ? "lg:pl-[68px]" : "lg:pl-[236px]")}>
        <header className="sticky top-0 z-20 h-[68px] border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex h-full items-center gap-3 px-4 sm:px-7">
            <button className="rounded-lg p-2 text-[var(--text-secondary)] lg:hidden" onClick={() => setDrawer(true)}><Menu size={19} /></button>
            <button onClick={() => setCollapsed((v) => !v)} className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] lg:flex" title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}</button>
            <div className="hidden sm:block">
              <div className="text-[13px] font-semibold text-[var(--text-primary)]">{greeting(clockNow ?? undefined, workspaceTimeZone)}, {displayName.split(" ")[0]}</div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                <span>{clockNow ? clockNow.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: workspaceTimeZone }) : "—"}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={clockNow?.toISOString()} className="font-mono tabular-nums text-[var(--text-secondary)]">
                  {clockNow ? clockNow.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: workspaceTimeZone }) : "--:--:--"}
                </time>
                <span className="rounded border border-[var(--border-subtle)] px-1 py-0.5 font-mono text-[8px] uppercase tracking-wide">
                  {clockNow ? new Intl.DateTimeFormat("en", { timeZone: workspaceTimeZone, timeZoneName: "short" }).formatToParts(clockNow).find((part) => part.type === "timeZoneName")?.value ?? workspaceTimeZone : "TZ"}
                </span>
              </div>
            </div>
            <button onClick={() => setPalette(true)} className="ml-auto flex h-9 w-full max-w-[330px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12px] text-[var(--text-muted)] shadow-sm"><Search size={14} /><span className="flex-1 text-left">Search Axion anything...</span><span className="hidden items-center gap-1 rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 text-[9.5px] sm:flex"><Command size={9} />K</span></button>
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 md:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Workspace Synced</div>
            <button onClick={toggleTheme} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)]" title="Toggle theme">{theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}</button>
            <div className="relative">
              <button onClick={() => setNotifications((v) => !v)} className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)]"><Bell size={15} />{(due.length + overdue.length) > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-orange-500" />}</button>
              {notifications && <div className="absolute right-0 top-12 w-[300px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-elevated)]"><div className="mb-2 text-xs font-bold text-[var(--text-primary)]">Attention</div>{due.length === 0 && overdue.length === 0 ? <p className="text-xs text-[var(--text-muted)]">No urgent items.</p> : <div className="space-y-2">{overdue.slice(0,3).map((t) => <div key={t.id} className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-600">Overdue: {t.title}</div>)}{due.slice(0,3).map((r) => <div key={r.id} className="rounded-lg bg-orange-500/10 px-3 py-2 text-xs text-orange-600">Reminder: {r.title}</div>)}</div>}</div>}
            </div>
          </div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-68px)] max-w-[1280px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {persistenceError && (
            <div role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[12px] text-rose-700 dark:text-rose-200">
              Workspace sync issue: {persistenceError}
            </div>
          )}
          {authError && (
            <div role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[12px] text-rose-700 dark:text-rose-200">
              Sign-out issue: {authError}
            </div>
          )}
          <motion.div
            key={pathname}
            className="workspace-content"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
