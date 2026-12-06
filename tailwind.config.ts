import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
        bg: "rgb(var(--bg-surface-muted-rgb) / <alpha-value>)",
        card: "rgb(var(--bg-surface-rgb) / <alpha-value>)",
        ink: "rgb(var(--text-primary-rgb) / <alpha-value>)",
        muted: "rgb(var(--text-muted-rgb) / <alpha-value>)",
        line: "color-mix(in srgb, var(--border-subtle) calc(100% * <alpha-value>), transparent)",
        brand: { DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)", soft: "#FF8A3D", tint: "rgb(var(--accent-tint-rgb) / <alpha-value>)", deep: "rgb(var(--accent-deep-rgb) / <alpha-value>)" },
        night: "#12100E",
        ok: "rgb(var(--status-ok-rgb) / <alpha-value>)",
        warn: "rgb(var(--status-warn-rgb) / <alpha-value>)",
        danger: "rgb(var(--status-danger-rgb) / <alpha-value>)",
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["10.5px", { lineHeight: "1.4" }],
      },
      borderRadius: { xl2: "16px", xl3: "22px", xl4: "30px" },
      boxShadow: {
        hair: "0 0 0 1px rgba(23,19,15,0.06)",
        card: "0 1px 2px rgba(23,19,15,0.04), 0 10px 30px -18px rgba(23,19,15,0.18)",
        lift: "0 2px 4px rgba(23,19,15,0.04), 0 24px 60px -28px rgba(23,19,15,0.28)",
        brand: "0 10px 26px -12px rgba(255,101,0,0.55)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.6)",
      },
      letterSpacing: { eyebrow: "0.18em" },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
};
export default config;
