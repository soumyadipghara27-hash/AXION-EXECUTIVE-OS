"use client";

import { motion } from "framer-motion";
import { InteractiveDotField } from "@/components/landing/InteractiveDotField";

const CIRCUIT_TRACES = [
  "M-40 150H190C246 150 246 218 302 218H410",
  "M-50 610H174C230 610 230 540 286 540H420",
  "M1040 188H824C768 188 768 258 712 258H608",
  "M1050 620H836C780 620 780 548 724 548H594",
];

const TELEMETRY = [
  { label: "RLS ISOLATED · AES-256", position: "left-5 top-[17%] sm:left-8" },
  { label: "AXION ROUTER · 34ms", position: "right-5 top-[31%] sm:right-8" },
  { label: "APPROVAL GATE · ACTIVE", position: "left-5 bottom-[25%] sm:left-8" },
  { label: "NEURAL SYNC · ONLINE", position: "right-5 bottom-[13%] sm:right-8" },
];

export function AuthAmbientCanvas() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <InteractiveDotField spacing={30} radius={175} />

      <svg className="absolute inset-0 h-full w-full opacity-55" viewBox="0 0 1000 800" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="auth-ambient-trace" x1="0" y1="0" x2="1000" y2="800" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FDBA74" stopOpacity=".04" />
            <stop offset=".5" stopColor="#F97316" stopOpacity=".34" />
            <stop offset="1" stopColor="#FDBA74" stopOpacity=".05" />
          </linearGradient>
          <linearGradient id="auth-ambient-packet" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
            <stop stopColor="#EA580C" stopOpacity="0" />
            <stop offset=".48" stopColor="#FDBA74" />
            <stop offset=".62" stopColor="#FFF7ED" />
            <stop offset="1" stopColor="#F97316" stopOpacity="0" />
          </linearGradient>
          <filter id="auth-ambient-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {CIRCUIT_TRACES.map((trace, index) => (
          <g key={trace}>
            <path d={trace} stroke="url(#auth-ambient-trace)" strokeWidth="1" />
            <motion.path
              d={trace}
              pathLength={1}
              stroke="url(#auth-ambient-packet)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="0.045 0.955"
              filter="url(#auth-ambient-glow)"
              animate={{ strokeDashoffset: [1, 0] }}
              transition={{
                duration: 7 + index * 0.8,
                repeat: Infinity,
                ease: "linear",
                delay: index * 1.15,
              }}
            />
            <motion.path
              d={trace}
              pathLength={1}
              stroke="#FDBA74"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeDasharray="0.018 0.982"
              filter="url(#auth-ambient-glow)"
              animate={{ strokeDashoffset: [1, 0] }}
              transition={{
                duration: 7 + index * 0.8,
                repeat: Infinity,
                ease: "linear",
                delay: index * 1.15 + 3.2,
              }}
            />
          </g>
        ))}
      </svg>

      {TELEMETRY.map((item, index) => (
        <motion.div
          key={item.label}
          className={`absolute ${item.position} rounded-full border border-orange-200/[0.12] bg-[#0B0D14]/45 px-3 py-1.5 font-mono text-[8px] font-medium tracking-[0.12em] text-orange-100/45 shadow-[0_8px_24px_-14px_rgba(249,115,22,0.3)] backdrop-blur-md sm:text-[9px]`}
          animate={{ y: [0, -5, 0] }}
          transition={{
            duration: 5 + index * 0.6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: index * 0.45,
          }}
        >
          {item.label}
        </motion.div>
      ))}
    </div>
  );
}
