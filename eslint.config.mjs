import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextCoreWebVitals,
  // Three.js scene objects and shader uniforms are intentionally mutable external state.
  // Keep React immutability checks enabled everywhere else.
  { files: ["src/components/universe/Scene.tsx"], rules: { "react-hooks/immutability": "off" } },
  // movies/ holds independent applications with their own tooling; scripts/ is plain Node.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "movies/**", "scripts/**", "public/**"]),
]);
