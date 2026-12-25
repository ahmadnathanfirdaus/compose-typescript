import composeTs from "compose-typescript/vite";
import { defineConfig, loadEnv } from "vite";
import docs from "./plugins/docs.ts";

/** Only a stand-in, for builds on a computer. The workflow on GitHub sets VITE_SITE_URL. */
const PLACEHOLDER_URL = "https://compose-typescript.example";

export default defineConfig(({ mode }) => {
  const url = loadEnv(mode, import.meta.dirname, "VITE_").VITE_SITE_URL || PLACEHOLDER_URL;
  return {
    plugins: [docs(), composeTs()],
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(url.replace(/\/+$/, "")) },
  };
});
