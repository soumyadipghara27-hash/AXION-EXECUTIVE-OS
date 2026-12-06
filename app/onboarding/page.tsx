"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { useWorkspace } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "What should Axion take off your plate?",
    options: ["Meetings and scheduling", "Tasks and deadlines", "Email triage", "Reminders and follow-ups", "Automations"],
  },
  {
    title: "When do you do your best work?",
    options: ["Early morning", "Late morning", "Afternoon", "Late evening"],
  },
  {
    title: "How should Axion behave?",
    options: ["Ask before anything sensitive", "Act first, tell me after", "Only answer when I ask"],
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[][]>([[], [], []]);
  const { updateProfile, addMemory } = useWorkspace();
  const { user } = useAuth();
  const router = useRouter();

  const toggle = (i: number, opt: string) => {
    setPicked((prev) => prev.map((p, idx) => (idx === i ? (p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]) : p)));
  };

  const finish = () => {
    updateProfile({
      onboarded: true,
      ...(user ? { name: user.name, email: user.email } : {}),
      ...(picked[1][0] ? { workStart: picked[1][0].includes("Early") ? "07:00" : picked[1][0].includes("Late morning") ? "10:00" : picked[1][0].includes("Afternoon") ? "12:00" : "18:00" } : {}),
    });
    if (picked[0].length) {
      addMemory({ key: "Focus areas", value: `Wants help with ${picked[0].join(", ").toLowerCase()}.`, category: "preference" });
    }
    if (picked[1][0]) {
      addMemory({ key: "Best working hours", value: `Prefers deep work in the ${picked[1][0].toLowerCase()}.`, category: "routine" });
    }
    router.push("/app");
  };

  const current = STEPS[step];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="font-sans text-[20px] font-bold tracking-[0.14em] text-ink">AXION</span>
            <span className="text-[10px] font-semibold uppercase tracking-eyebrow text-brand">Executive Command</span>
          </div>
          <span className="text-[11.5px] text-muted">Step {step + 1} of {STEPS.length}</span>
        </div>

        <div className="mb-6 flex gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-brand" : "bg-line")} />
          ))}
        </div>

        <div className="card p-6 sm:p-8">
          <div className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand">
            <Sparkles size={12} /> Setup
          </div>
          <h1 className="display mb-5 text-[26px] leading-tight sm:text-[30px]">{current.title}</h1>

          <div className="space-y-2">
            {current.options.map((opt) => {
              const on = picked[step].includes(opt);
              return (
                <button
                  key={opt}
                  onClick={() => toggle(step, opt)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl2 border px-4 py-3 text-left text-[13.5px] transition-colors",
                    on ? "border-brand bg-brand-tint/60 text-ink" : "border-line bg-white text-ink/80 hover:border-ink/20",
                  )}
                >
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-brand bg-brand text-white" : "border-line")}>
                    {on && <Check size={12} />}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button onClick={() => (step === 0 ? router.push("/app") : setStep(step - 1))} className="btn-quiet text-[12.5px]">
              {step === 0 ? "Skip for now" : "Back"}
            </button>
            <button onClick={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))} className="btn-primary">
              {step === STEPS.length - 1 ? "Enter my workspace" : "Continue"} <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted">
          You can change all of this later in Settings. Axion only remembers what you approve.
        </p>
      </div>
    </div>
  );
}
