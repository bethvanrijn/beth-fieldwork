import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
export default defineConfig([
  ...next,
  // Public pages use ordinary HTML navigation so the static archive is usable without hydration.
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
  globalIgnores(["out/**", ".next/**", "artifacts/**", "next-env.d.ts"]),
]);
