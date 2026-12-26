/**
 * Writes one version into both packages, and into everything that names it: the templates and "Getting started".
 *
 *   node scripts/set-version.mjs 0.2.0          writes it
 *   node scripts/set-version.mjs v0.2.0 --check only says whether everything has this version, for a release
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const [tag = "", mode] = process.argv.slice(2);
const version = tag.replace(/^v/, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Say which version, such as 0.2.0.");

const OWN = /^( *"version": ")[^"]+/m;
const USED = /("compose-typescript": "\^)\d[^"]*/g;
const templates = await readdir(join(root, "create/templates"));
const files = [
  ["package.json", OWN], ["create/package.json", OWN], ["website/content/docs/getting-started.md", USED], ["website/content/docs/component-packages.md", USED],
  ...templates.filter((name) => !["base", "compose-ui"].includes(name)).map((name) => [`create/templates/${name}/package.json`, USED]),
];

let wrong = 0;
for (const [file, pattern] of files) {
  const before = await readFile(join(root, file), "utf8");
  const after = before.replace(pattern, (_, start) => start + version);
  if (before === after) continue;
  if (mode === "--check") {
    console.error(`${file} has another version than ${version}.`);
    wrong++;
  } else {
    await writeFile(join(root, file), after);
    console.log(file);
  }
}
const changes = await readFile(join(root, "CHANGELOG.md"), "utf8");
if (!changes.includes(`\n## ${version}`)) {
  console.error(`CHANGELOG.md says nothing about ${version}.`);
  wrong++;
}
process.exitCode = wrong ? 1 : 0;
