import React from "react";
import { AnimatedBeamLine, RevealSection } from "@/components/MotionPrimitives";

export function WorkflowPipelineSection() {
  return (
    <RevealSection>
    <section className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-3xl bg-[#090b12] px-5 py-10 text-white sm:px-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-400">Deterministic automation</p>
        <h2 className="mt-2 text-3xl font-bold sm:text-5xl">TRIGGER <span className="text-orange-500">→</span> CONDITION <span className="text-orange-500">→</span> ACTION</h2>
        <div className="mt-8 grid items-center gap-3 md:grid-cols-[1fr_48px_1fr_48px_1fr]">
          {[["TRIGGER","Meeting scheduled","< 200 ms"],["CONDITION","High priority?","99.9% reliable"],["ACTION","Create prep + reminder","1.2s execution"]].map((node,i)=><React.Fragment key={node[0]}><div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><div className="text-[9px] font-bold tracking-[0.14em] text-orange-400">{node[0]}</div><div className="mt-3 text-sm font-semibold">{node[1]}</div><div className="mt-2 text-[10.5px] text-slate-400">{node[2]}</div></div>{i<2&&<AnimatedBeamLine className="hidden md:flex"/>}</React.Fragment>)}
        </div>
      </div>
    </section>
    </RevealSection>
  );
}
