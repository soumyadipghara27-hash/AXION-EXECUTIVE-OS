"use client";

import { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ size = "md", showTagline = true, className = "" }: BrandLogoProps) {
  const dims = size === "sm" ? 34 : size === "lg" ? 48 : 40;
  const gradientId = useId().replace(/:/g, "");
  const coreId = `${gradientId}-core`;

  return (
    <div className={`inline-flex select-none items-center gap-2.5 ${className}`}>
      <div className="relative flex shrink-0 items-center justify-center" style={{ width: dims, height: dims }}>
        <svg width={dims} height={dims} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="10" y1="4" x2="39" y2="43" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
            <radialGradient id={coreId} cx="0" cy="0" r="1" gradientTransform="translate(24 23) rotate(90) scale(5.5)" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFDF7" />
              <stop offset=".35" stopColor="#FFE7C2" />
              <stop offset="1" stopColor="#FDBA74" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="21.1" stroke={`url(#${gradientId})`} strokeOpacity=".38" strokeWidth=".8" />
          <circle cx="24" cy="24" r="18.8" stroke={`url(#${gradientId})`} strokeOpacity=".88" strokeWidth="1.15" />
          <path d="M24 4.1L39.9 13.25V31.55L24 42.6L8.1 31.55V13.25L24 4.1Z" stroke={`url(#${gradientId})`} strokeWidth="1.15" strokeLinejoin="round" />
          <path d="M24 12.1L34.1 33.1H29.45L24 21.25L18.55 33.1H13.9L24 12.1Z" fill={`url(#${gradientId})`} />
          <path d="M19.2 29.2H28.8" stroke="#FFF7ED" strokeOpacity=".9" strokeWidth="1.15" strokeLinecap="round" />
          <circle cx="24" cy="23" r="5.5" fill={`url(#${coreId})`} />
          <circle cx="24" cy="23" r="1.05" fill="#FFFDF7" />
          <path d="M3.3 17.5C6.1 10.1 13.8 5 24 5M44.7 30.5C41.9 37.9 34.2 43 24 43" stroke={`url(#${gradientId})`} strokeOpacity=".62" strokeWidth=".85" strokeLinecap="round" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-[16px] font-extrabold tracking-[0.15em] text-[#C2410C] dark:text-[#FDBA74]">AXION</span>
          <span className="rounded border border-orange-600/25 bg-orange-500/10 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-widest text-orange-700 dark:border-orange-400/30 dark:text-orange-300">OS</span>
        </div>
        {showTagline && <span className="mt-1 whitespace-nowrap font-mono text-[8px] font-medium uppercase tracking-[0.15em] text-[var(--text-muted)]">Executive Command</span>}
      </div>
    </div>
  );
}
