"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Info, X } from "lucide-react";

export function DemoModeNotice({ message }: { message: string }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {visible && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="pointer-events-auto relative flex w-full max-w-[440px] items-start gap-3 overflow-hidden rounded-2xl border border-orange-400/20 bg-[#101116]/95 px-4 py-3.5 text-left shadow-[0_18px_50px_-18px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-500/10 text-orange-300">
              <Info size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold tracking-wide text-orange-100">Demo workspace</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-slate-300">{message}</span>
            </span>
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-white"
              aria-label="Dismiss demo notice"
            >
              <X size={14} />
            </button>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 5, ease: "linear" }}
              className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-orange-300 via-orange-500 to-amber-300"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
