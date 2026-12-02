import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pista: { 50: "#f2f7ef", 100: "#e0ecd8", 500: "#4d7c3a", 600: "#3d6630", 700: "#2f5026" },
        saffron: { 400: "#e8a33d", 500: "#d98b1f", 600: "#b8721a" },
        ink: "#1d241a",
        cream: "#fbf8f1",
      },
      fontFamily: {
        sans: ["Vazirmatn", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
