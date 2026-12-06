"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export const LUXURY_EASE = [0.16, 1, 0.3, 1] as const;

export function SpotlightCard({
  children,
  className = "",
  glowColor = "rgba(249, 115, 22, 0.14)",
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: -300, y: -300 });
  const [hovered, setHovered] = useState(false);
  const reduceMotion = useReducedMotion();

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setCoords({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.3, ease: LUXURY_EASE }}
      className={`enterprise-card relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-500"
        style={{ opacity: hovered && !reduceMotion ? 1 : 0, background: `radial-gradient(460px circle at ${coords.x}px ${coords.y}px,${glowColor}, transparent 65%)` }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  suffix = "",
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      setCurrent(value);
      return;
    }

    const duration = 950;
    const start = performance.now();
    let frameId = 0;
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setCurrent(value * (1 - Math.pow(1 - progress, 4)));
      if (progress < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [inView, reduceMotion, value]);

  return <span ref={ref} className="tabular-kpi">{current.toFixed(decimals)}{suffix}</span>;
}

export function AnimatedBeamLine({ className = "" }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      <svg className="h-6 w-full" viewBox="0 0 120 24" fill="none" preserveAspectRatio="none">
        <line x1="0" y1="12" x2="120" y2="12" stroke="rgba(249,115,22,0.22)" strokeWidth="2" strokeDasharray="4 4" />
        {!reduceMotion && <motion.line x1="0" y1="12" x2="45" y2="12" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" initial={{ x: -50 }} animate={{ x: 130 }} transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }} />}
      </svg>
    </div>
  );
}

export function RevealSection({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.65, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
