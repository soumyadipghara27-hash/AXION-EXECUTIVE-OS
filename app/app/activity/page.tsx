"use client";

import { useState } from "react";
import { Activity, Bot, Cog, User, Workflow } from "lucide-react";
import { Badge, Card, PageHead } from "@/components/ui";
import { useWorkspace } from "@/lib/store";
import { cn, fmtDate, fmtTime } from "@/lib/utils";

const ACTORS = ["all", "user", "ai", "automation", "system"] as const;

export default function ActivityPage() {
  const { ws } = useWorkspace();
  const [filter, setFilter] = useState<(typeof ACTORS)[number]>("all");

  const logs = ws.activity.filter((a) => filter === "all" || a.actor === filter);
  const groups = logs.reduce<Record<string, typeof logs>>((acc, a) => {
    const key = fmtDate(a.at, { weekday: "long", day: "numeric", month: "long" });
    (acc[key] ??= []).push(a);
    return acc;
  }, {});

  const icon = (actor: string) =>
    actor === "ai" ? Bot : actor === "automation" ? Workflow : actor === "system" ? Cog : User;
  const tone = (actor: string) =>
    actor === "ai" ? "bg-brand-tint text-brand" : actor === "automation" ? "bg-[#DBEAFE] text-[#1D4ED8]" : actor === "system" ? "bg-bg text-muted" : "bg-[#DCFCE7] text-ok";

  return (
    <div>
      <PageHead
        eyebrow="Activity history"
        title={<>Every action, <em className="italic text-brand">on the record.</em></>}
        sub="A unified timeline of what you did, what Axion did and what your automations ran. Nothing changes silently."
      />

      <div className="mb-5 flex gap-1.5 overflow-x-auto">
        {ACTORS.map((a) => (
          <button
            key={a}
            onClick={() => setFilter(a)}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[12px] capitalize", filter === a ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink")}
          >
            {a}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {Object.entries(groups).map(([day, items]) => (
          <div key={day}>
            <div className="mb-3 flex items-center gap-2">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted">{day}</h2>
              <div className="h-px flex-1 bg-line" />
              <Badge>{items.length}</Badge>
            </div>
            <Card className="p-0">
              <div className="divide-y divide-line">
                {items.map((a) => {
                  const Icon = icon(a.actor);
                  return (
                    <div key={a.id} className="flex items-start gap-3 px-4 py-3">
                      <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", tone(a.actor))}>
                        <Icon size={13} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium text-ink">{a.action}</div>
                        {a.detail && <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{a.detail}</p>}
                      </div>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-muted">{fmtTime(a.at)}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        ))}

        {logs.length === 0 && (
          <Card>
            <div className="flex flex-col items-center py-12 text-center">
              <Activity size={22} className="mb-2 text-muted" />
              <p className="text-[13px] text-muted">No activity for this filter yet.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
