import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        subtle: "var(--subtle)",
        line: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        ink: {
          DEFAULT: "var(--ink)",
          secondary: "var(--ink-secondary)",
          muted: "var(--ink-muted)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
          active: "var(--primary-active)",
          tint: "var(--primary-tint)",
          foreground: "var(--primary-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          tint: "var(--accent-tint)",
        },
        success: {
          DEFAULT: "var(--success)",
          tint: "var(--success-tint)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          tint: "var(--warning-tint)",
        },
        danger: {
          DEFAULT: "var(--danger)",
          tint: "var(--danger-tint)",
        },
        background: "var(--canvas)",
        foreground: "var(--ink)",
        card: {
          DEFAULT: "var(--surface)",
          foreground: "var(--ink)",
        },
        popover: {
          DEFAULT: "var(--surface)",
          foreground: "var(--ink)",
        },
        secondary: {
          DEFAULT: "var(--subtle)",
          foreground: "var(--ink)",
        },
        muted: {
          DEFAULT: "var(--subtle)",
          foreground: "var(--ink-muted)",
        },
        border: "var(--border)",
        input: "var(--border)",
        ring: "var(--primary)",
        destructive: "var(--danger)",
        dusk: {
          bg: "var(--dusk-bg)",
          surface: "var(--dusk-surface)",
          line: "var(--dusk-line)",
          "line-strong": "var(--dusk-line-strong)",
          ink: "var(--dusk-ink)",
          secondary: "var(--dusk-ink-secondary)",
          muted: "var(--dusk-ink-muted)",
          accent: "var(--dusk-accent)",
          "accent-ink": "var(--dusk-accent-ink)",
          "accent-strong": "var(--dusk-accent-strong)",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      fontSize: {
        "12": ["12px", { lineHeight: "1.5" }],
        "13": ["13px", { lineHeight: "1.5" }],
        sm: ["14px", { lineHeight: "1.5" }],
        base: ["16px", { lineHeight: "1.5" }],
        lg: ["18px", { lineHeight: "1.25" }],
        xl: ["20px", { lineHeight: "1.25" }],
        "2xl": ["24px", { lineHeight: "1.25" }],
        "3xl": ["30px", { lineHeight: "1.25" }],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
      },
      spacing: {
        sidebar: "224px",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgb(17 24 39 / 0.04)",
      },
      keyframes: {
        "skeleton-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        "overlay-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "translate(-50%, calc(-50% + 8px))" },
          to: { opacity: "1", transform: "translate(-50%, -50%)" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "blur-in": {
          from: { opacity: "0", filter: "blur(6px)", transform: "translateY(4px)" },
          to: { opacity: "1", filter: "blur(0)", transform: "translateY(0)" },
        },
      },
      animation: {
        "skeleton-pulse": "skeleton-pulse 1.4s ease-in-out infinite",
        "overlay-in": "overlay-in 120ms ease-out",
        "dialog-in": "dialog-in 180ms ease-out",
        "fade-in": "fade-in 180ms ease-out",
        "blur-in": "blur-in var(--blur-duration, 180ms) ease-out both",
      },
      transitionDuration: {
        120: "120ms",
        180: "180ms",
      },
    },
  },
  plugins: [],
};

export default config;
