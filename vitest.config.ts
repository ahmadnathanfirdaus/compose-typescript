import { defineConfig } from "vitest/config";
import composeTs from "./plugin/index.js";

export default defineConfig({
  plugins: [composeTs({ prerender: false })],
  test: {
    include: ["tests/**/*.test.ts"], environment: "happy-dom", setupFiles: ["./tests/setup.ts"],
    // Several files run at once, and GitHub has slow computers. Something that hangs is still found.
    testTimeout: 30_000, hookTimeout: 60_000,
  },
});
