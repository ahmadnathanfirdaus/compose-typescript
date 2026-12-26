import composeTs from "compose-typescript/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [composeTs({ prerender: false })],
  test: { environment: "happy-dom", include: ["tests/**/*.test.ts"] },
});
