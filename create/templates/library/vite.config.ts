import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

// Only for the page in demo/. The package itself is made by TypeScript alone, see tsconfig.build.json.
export default defineConfig({
  plugins: [composeTs({ entry: "/demo/main.ts" })],
  build: { outDir: "dist-demo" },
});
