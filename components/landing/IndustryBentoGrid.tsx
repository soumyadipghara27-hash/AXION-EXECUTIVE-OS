import { AnimatedNumber, RevealSection, SpotlightCard } from "@/components/MotionPrimitives";

export function IndustryBentoGrid() {
  const industries = [
    { title:"Operations & Supply Chain", span:"lg:col-span-7", metric:99.2, suffix:"%", decimals:1, label:"SLA health", rows:["Vendor audit", "Inventory exception", "Carrier escalation"] },
    { title:"Executive Leadership", span:"lg:col-span-5", metric:12, suffix:"", decimals:0, label:"decisions queued", rows:["Board prep", "Quarterly review", "Budget approval"] },
    { title:"Engineering & Product", span:"lg:col-span-5", metric:18, suffix:"h", decimals:0, label:"saved this week", rows:["Sprint triage", "Release readiness", "Incident follow-up"] },
    { title:"Client Operations", span:"lg:col-span-7", metric:4.8, suffix:"×", decimals:1, label:"faster follow-ups", rows:["Client briefing", "Renewal pipeline", "Stakeholder recap"] },
  ];
  return (
    <section className="bg-[var(--bg-canvas)] px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-[1200px]">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600">Built for critical work</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">One command center. Every operating rhythm.</h2>
        <div className="mt-8 grid gap-4 lg:grid-cols-12">
          {industries.map((item, index) => (
            <RevealSection key={item.title} delay={index * 0.08} className={item.span}>
            <SpotlightCard className="h-full rounded-2xl p-5">
              <div className="flex items-start justify-between"><h3 className="text-sm font-bold text-[var(--text-primary)]">{item.title}</h3><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-600">LIVE</span></div>
              <div className="mt-5 grid gap-4 sm:grid-cols-[140px_1fr]"><div className="rounded-xl bg-[var(--bg-surface-muted)] p-4"><div className="tabular-kpi text-3xl font-bold text-orange-600"><AnimatedNumber value={item.metric} suffix={item.suffix} decimals={item.decimals}/></div><div className="mt-1 text-[10.5px] text-[var(--text-muted)]">{item.label}</div></div><div className="space-y-1.5">{item.rows.map((row,i)=><div key={row} className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[11.5px] text-[var(--text-secondary)]"><span className="h-1.5 w-1.5 rounded-full bg-orange-500"/><span className="flex-1">{row}</span><span className="text-[9.5px] text-[var(--text-muted)]">{i===0?"Now":`${i+1}h`}</span></div>)}</div></div>
            </SpotlightCard>
            </RevealSection>
          ))}
        </div>
      </div>
    </section>
  );
}
