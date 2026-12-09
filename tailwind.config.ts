import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        magi: {
          abyss: "#040d1d",
          navy: "#081936",
          royal: "#0e2b5c",
          cerulean: "#17468c",
          azure: "#2563eb",
          sky: "#38bdf8",
          mist: "#bae6fd",
          gold: "#e5b857",
          goldLight: "#fde68a",
        },
      },
      fontFamily: {
        serif: ["Georgia", '"Palatino Linotype"', '"Book Antiqua"', "serif"],
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
