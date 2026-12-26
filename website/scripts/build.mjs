/**
 * Builds all sites into one folder, as they are published: the framework at its root, Compose UI in `ui`, and Compose Material in `material`.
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

/** The design systems, by the folder that they are in here and on the published site. */
const DESIGN_SYSTEMS = ["ui", "material"];
// Each build empties its folder, so the design systems go to places of their own first.
const places = await Promise.all(DESIGN_SYSTEMS.map((name) => mkdtemp(join(root, `node_modules/.${name}-site-`))));
try {
  await Promise.all([build("vite.config.ts", ["--base", base, "--outDir", outDir]), build(`${DESIGN_SYSTEMS[0]}/vite.config.ts`, ["--base", `${base}${DESIGN_SYSTEMS[0]}/`, "--outDir", places[0]])]);
  for (const [i, name] of DESIGN_SYSTEMS.entries()) {
    // Two at a time is as much as a small computer has memory for.
    if (i) await build(`${name}/vite.config.ts`, ["--base", `${base}${name}/`, "--outDir", places[i]]);
    await rm(join(outDir, name), { recursive: true, force: true });
    await rename(places[i], join(outDir, name));
    // Search engines only read the robots.txt at the root, so that one names every list of pages.
    const [sitemap] = /^Sitemap:.*$/m.exec(await readFile(join(outDir, name, "robots.txt"), "utf8"));
    await appendFile(join(outDir, "robots.txt"), `${sitemap}\n`);
    await rm(join(outDir, name, "robots.txt"));
  }
} catch (error) {
  console.error(error.stdout ?? "", error.stderr ?? error);
  process.exitCode = 1;
} finally {
  await Promise.all(places.map((place) => rm(place, { recursive: true, force: true })));
}
if (!process.exitCode) console.log(`All sites are in ${outDir}`);
