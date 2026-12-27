import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#07060d", soft: "#0f0d1a" },
        brand: {
          50: "#f5f0ff",
          200: "#d8c5ff",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
          900: "#2e1065",
        },
      },
      backgroundImage: {
        "gradient-brand":
          "linear-gradient(135deg, #8b5cf6 0%, #6366f1 50%, #3b82f6 100%)",
      },
      boxShadow: { glow: "0 0 40px -10px rgba(139,92,246,.7)" },
    },
  },
  plugins: [],
} satisfies Config;
