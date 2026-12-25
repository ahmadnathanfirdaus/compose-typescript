import composeTs from "compose-typescript/vite";
import { defineConfig } from "vitest/config";
import docs from "./plugins/docs.ts";

export default defineConfig({
  plugins: [docs(), composeTs({ prerender: false })],
  define: { "import.meta.env.VITE_SITE_URL": JSON.stringify("https://compose-typescript.example") },
  test: { environment: "happy-dom", include: ["tests/**/*.test.ts"], testTimeout: 20_000 },
});
