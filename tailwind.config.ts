import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { bg: "#070a18", bg2: "#0d1230", ink: "#e8ecff", mut: "#8f99c7", line: "#232b55", vio: "#8b5cf6", blu: "#4f7cff", cy: "#22d3ee" } } },
  plugins: [],
  corePlugins: { preflight: false }, // keep the Phase 1.1 look exactly; its CSS has its own base rules
} satisfies Config;
