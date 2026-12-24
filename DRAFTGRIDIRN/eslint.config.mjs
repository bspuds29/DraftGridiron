import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", ".claude/**"] },
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // Logos and headshots come from ESPN's CDN already resized, so sending them
      // through Vercel's image optimizer would only add cost.
      "@next/next/no-img-element": "off",
      // These components restore saved boards, drafts and notes from localStorage
      // after mount, which has to set state in an effect.
      "react-hooks/set-state-in-effect": "off",
    },
  },
];

export default config;
