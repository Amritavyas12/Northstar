import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "var(--color-navy-950)",
          900: "var(--color-navy-900)",
          800: "var(--color-navy-800)",
          700: "var(--color-navy-700)",
          600: "var(--color-navy-600)",
        },
        blue: {
          600: "var(--color-blue-600)",
          500: "var(--color-blue-500)",
          400: "var(--color-blue-400)",
          200: "var(--color-blue-200)",
          100: "var(--color-blue-100)",
        },
        slate: {
          900: "var(--color-slate-900)",
          700: "var(--color-slate-700)",
          500: "var(--color-slate-500)",
          300: "var(--color-slate-300)",
          100: "var(--color-slate-100)",
          50: "var(--color-slate-50)",
        },
        amber: {
          600: "var(--color-amber-600)",
          500: "var(--color-amber-500)",
          100: "var(--color-amber-100)",
        },
        teal: {
          600: "var(--color-teal-600)",
          500: "var(--color-teal-500)",
          100: "var(--color-teal-100)",
        },
        rust: {
          600: "var(--color-rust-600)",
          500: "var(--color-rust-500)",
          100: "var(--color-rust-100)",
        },
        status: {
          high: {
            surface: "var(--color-status-high-surface)",
            text: "var(--color-status-high-text)",
          },
          moderate: {
            surface: "var(--color-status-moderate-surface)",
            text: "var(--color-status-moderate-text)",
          },
          low: {
            surface: "var(--color-status-low-surface)",
            text: "var(--color-status-low-text)",
          },
          positive: {
            surface: "var(--color-status-positive-surface)",
            text: "var(--color-status-positive-text)",
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
      },
      fontSize: {
        xs: "var(--font-size-xs)",
        sm: "var(--font-size-sm)",
        base: "var(--font-size-base)",
        lg: "var(--font-size-lg)",
        xl: "var(--font-size-xl)",
        "2xl": "var(--font-size-2xl)",
        "3xl": "var(--font-size-3xl)",
        "4xl": "var(--font-size-4xl)",
      },
      borderRadius: {
        lg: "var(--radius-lg)",
        md: "var(--radius-md)",
        sm: "var(--radius-sm)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        panel: "var(--shadow-panel)",
      },
    },
  },
  plugins: [],
};

export default config;
