import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bazaar Rows tokens (selected direction)
        bz: {
          bg: "#FBF6EC",
          ink: "#1B2118",
          accent: "#2F5D2A",
          "accent-strong": "#26491F",
          soft: "#E7EEDF",
          line: "#E2D9C6",
          muted: "#55604F",
          sand: "#F2EADA",
          saffron: "#9A5B10",
          frame: "#1B2118",
        },
        // legacy aliases kept so the other pages inherit the same palette
        pista: { 50: "#F3F6EF", 100: "#E2D9C6", 500: "#2F5D2A", 600: "#2F5D2A", 700: "#26491F" },
        saffron: { 400: "#C98430", 500: "#B0721F", 600: "#9A5B10" },
        ink: "#1B2118",
        cream: "#FBF6EC",
      },
      borderRadius: {
        bz: "10px",
      },
      boxShadow: {
        bz: "0 1px 2px rgba(27,33,24,0.06), 0 12px 28px -18px rgba(27,33,24,0.35)",
        "bz-dark": "0 18px 40px -24px rgba(0,0,0,0.65)",
      },
      maxWidth: {
        page: "1200px",
      },
      fontSize: {
        display: ["clamp(1.75rem, 1.05rem + 2.6vw, 2.75rem)", { lineHeight: "1.35", letterSpacing: "-0.01em" }],
        h2: ["clamp(1.25rem, 1.05rem + 0.9vw, 1.75rem)", { lineHeight: "1.45" }],
        h3: ["1.125rem", { lineHeight: "1.6" }],
        "body-lg": ["1rem", { lineHeight: "1.9" }],
        body: ["0.9375rem", { lineHeight: "1.85" }],
        caption: ["0.8125rem", { lineHeight: "1.75" }],
      },
      fontFamily: {
        sans: ["var(--font-vazirmatn)", "Vazirmatn", "IRANSansX", "Segoe UI", "Tahoma", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
