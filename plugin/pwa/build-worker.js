import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripLogs } from "../strip-logs.js";

const WORKER = fileURLToPath(new URL("../../src/pwa/worker/index.ts", import.meta.url)).replaceAll("\\", "/");
const ENTRY = "virtual:compose-typescript-worker";

/** One classic script without imports, because not every browser runs a service worker as a module. */
export const buildWorker = async (config, workerFile, workerConfig, { minify = true, debugLogs = false } = {}) => {
  const { build } = await import("vite");
  const start = `import { installWorker } from ${JSON.stringify(WORKER)};\ninstallWorker();`;
  const { output } = await build({
    root: config.root, mode: config.mode, configFile: false, logLevel: "error", publicDir: false,
    resolve: { alias: config.resolve.alias },
    define: { __COMPOSE_TS_WORKER__: JSON.stringify(workerConfig) },
    plugins: [stripLogs({ keep: debugLogs }), {
      name: "compose-typescript:worker-entry",
      resolveId: (id) => (id === ENTRY ? `\0${ENTRY}` : undefined),
      load: (id) => (id === `\0${ENTRY}` ? start : undefined),
    }],
    build: { write: false, minify, rollupOptions: { input: workerFile ? join(config.root, workerFile) : ENTRY, output: { format: "iife", entryFileNames: "sw.js", codeSplitting: false } } },
  });
  return output[0].code;
};
