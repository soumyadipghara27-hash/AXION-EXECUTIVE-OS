export function ComparisonSection() {
  return (
    <section className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-[1200px]">
        <h2 className="text-center text-3xl font-bold text-[var(--text-primary)]">One source of truth beats six disconnected tabs.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6"><p className="mb-4 text-sm font-bold text-[var(--text-muted)]">Fragmented 6-App Stack</p>{["Switch between tools","Manual status updates","Missed cross-app context","Unclear executive priority"].map((x)=><div key={x} className="border-t border-[var(--border-subtle)] py-3 text-sm text-[var(--text-secondary)]">— {x}</div>)}</div>
          <div className="rounded-2xl border border-orange-500/30 bg-orange-500/[0.04] p-6"><p className="mb-4 text-sm font-bold text-orange-600">Axion Unified Executive Command Center</p>{["One conversational surface","Actions executed in real data","Live tasks, meetings and reminders","Risk-ranked daily priorities"].map((x)=><div key={x} className="border-t border-orange-500/15 py-3 text-sm font-medium text-[var(--text-primary)]">✓ {x}</div>)}</div>
        </div>
      </div>
    </section>
  );
}
