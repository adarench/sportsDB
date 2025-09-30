import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // BYU branding
        'byu-blue': '#002E5D',
        'byu-navy': '#002E5D',
        'byu-royal': '#0062B8',
        'byu-tan': '#C5B783',
      },
    },
  },
  plugins: [],
};
export default config;