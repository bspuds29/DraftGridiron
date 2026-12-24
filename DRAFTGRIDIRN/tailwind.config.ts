import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/{app,components}/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: "var(--accent)",
      },
    },
  },
};

export default config;
