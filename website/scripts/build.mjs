/**
 * Builds both sites into one folder, as they are published: the framework at its root, and Compose UI in `ui`.
 *
 *   node scripts/build.mjs [--base /folder/] [--outDir dist]
 */
import { execFile } from "node:child_process";
import { appendFile, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
const { values } = parseArgs({ options: { base: { type: "string", default: "/" }, outDir: { type: "string", default: "dist" } } });
const base = `/${values.base.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");
const outDir = resolve(root, values.outDir);

const build = async (config, args) => {
  const command = [join(root, "node_modules/vite/bin/vite.js"), "build", "--config", config, "--emptyOutDir", "--logLevel", "warn", ...args];
  const { stdout, stderr } = await promisify(execFile)(process.execPath, command, { cwd: root, maxBuffer: 1 << 26 });
  process.stdout.write(stdout + stderr);
};

// Side by side, so Compose UI goes to a place of its own first: each build empties its folder.
const uiDir = await mkdtemp(join(root, "node_modules/.ui-site-"));
try {
  await Promise.all([build("vite.config.ts", ["--base", base, "--outDir", outDir]), build("ui/vite.config.ts", ["--base", `${base}ui/`, "--outDir", uiDir])]);
  await rm(join(outDir, "ui"), { recursive: true, force: true });
  await rename(uiDir, join(outDir, "ui"));
  // Search engines only read the robots.txt at the root, so that one names both lists of pages.
  const [sitemap] = /^Sitemap:.*$/m.exec(await readFile(join(outDir, "ui/robots.txt"), "utf8"));
  await appendFile(join(outDir, "robots.txt"), `${sitemap}\n`);
  await rm(join(outDir, "ui/robots.txt"));
} catch (error) {
  console.error(error.stdout ?? "", error.stderr ?? error);
  process.exitCode = 1;
} finally {
  await rm(uiDir, { recursive: true, force: true });
}
if (!process.exitCode) console.log(`Both sites are in ${outDir}`);
