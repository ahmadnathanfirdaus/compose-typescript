import { defineConfig } from "vitest/config";
import composeTs from "./plugin/index.js";

export default defineConfig({
  plugins: [composeTs({ prerender: false })],
  test: { include: ["tests/**/*.test.ts"], environment: "happy-dom", setupFiles: ["./tests/setup.ts"] },
});
