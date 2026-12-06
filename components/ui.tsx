"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import type { Priority } from "@/lib/types";

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("eyebrow", className)}>{children}</div>;
}

export function PageHead({
  eyebrow,
  title,
  sub,
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
        <h1 className="font-sans text-[30px] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[40px]">{title}</h1>
        {sub && <p className="mt-2.5 max-w-2xl text-[13px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {action && <div className="flex shrink-0 gap-2">{action}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("card p-5 sm:p-6", className)}>{children}</div>;
}

export function CardHead({
  title,
  count,
  action,
}: {
  title: string;
  count?: number | string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
        {title}
        {count !== undefined && (
          <span className="rounded-full bg-bg px-2 py-0.5 text-[11px] font-semibold text-muted">{count}</span>
        )}
      </h2>
      {action}
    </div>
  );
}

const priorityStyle: Record<Priority, string> = {
  urgent: "bg-[#FEE2E2] text-[#B91C1C]",
  high: "bg-brand-tint text-brand-deep",
  medium: "bg-[#FEF3C7] text-[#92400E]",
  low: "bg-[#F1F5F9] text-[#475569]",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={cn("badge capitalize", priorityStyle[priority])}>{priority}</span>;
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "ok" | "warn" | "danger";
  className?: string;
}) {
  const tones = {
    neutral: "bg-bg text-muted",
    brand: "bg-brand-tint text-brand-deep",
    ok: "bg-[#DCFCE7] text-[#15803D]",
    warn: "bg-[#FEF3C7] text-[#92400E]",
    danger: "bg-[#FEE2E2] text-[#B91C1C]",
  };
  return <span className={cn("badge", tones[tone], className)}>{children}</span>;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl2 border border-dashed border-line bg-bg/40 px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">{icon}</div>
      <h3 className="mb-1 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mb-5 max-w-sm text-sm leading-relaxed text-muted">{body}</p>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-line/60", className)} />;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        className={cn(
          "max-h-[92vh] w-full overflow-y-auto rounded-t-xl3 border border-line bg-card shadow-lift sm:rounded-xl3 scroll-thin",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="font-serif text-lg text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-bg hover:text-ink" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="mb-4 block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div>
      <div className="eyebrow mb-1.5">{label}</div>
      <div className="display text-[28px] leading-none">{value}</div>
      {hint && <div className="mt-1.5 text-[12px] text-muted">{hint}</div>}
    </div>
  );
}
