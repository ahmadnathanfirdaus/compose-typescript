import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, type InlineConfig } from "vite";
import { vi } from "vitest";
import composeTs, { type ComposeTsOptions } from "../plugin/index.js";

export interface BuiltSite {
  /** Holds dist and dist-server. */
  dir: string;
  read(file: string): Promise<string>;
  dispose(): Promise<void>;
}
/** Runs the real build of a fixture into a temporary folder. */
export const buildFixture = async (root: string, options: ComposeTsOptions = {}, config: InlineConfig = {}): Promise<BuiltSite> => {
  vi.stubEnv("NODE_ENV", "production"); // Vitest sets "test", which would build a dev bundle
  // On a Mac this folder is a link, and one module under two names would be loaded twice.
  const dir = await mkdtemp(join(await realpath(tmpdir()), "compose-typescript-"));
  try {
    await build({
      root, configFile: false, logLevel: "error", ...config,
      ...(!config.configFile && { plugins: [composeTs(options), config.plugins] }), build: { ...config.build, outDir: join(dir, "dist"), emptyOutDir: true },
    });
  } finally {
    vi.unstubAllEnvs();
  }
  return {
    dir, read: (file) => readFile(join(dir, "dist", file), "utf8"),
    dispose: () => rm(dir, { recursive: true, force: true }),
  };
};
export const fixture = (name: string): string => join(import.meta.dirname, "fixture", name);
