/**
 * Writes one version into both packages, and into everything that names it: the templates, "Getting started", and the skill.
 *
 *   node scripts/set-version.mjs 0.2.0          writes it
 *   node scripts/set-version.mjs v0.2.0 --check only says whether everything has this version, for a release
 */
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const [tag = "", mode] = process.argv.slice(2);
const version = tag.replace(/^v/, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Say which version, such as 0.2.0.");

const OWN = /^( *"version": ")[^"]+/m;
const USED = /("compose-typescript": "\^)\d[^"]*/g;
const templates = await readdir(join(root, "create/templates"));
const [major, minor] = version.split(".");
const files = [
  ["package.json", OWN], ["create/package.json", OWN], ["website/content/docs/getting-started.md", USED], ["website/content/docs/component-packages.md", USED],
  ["skills/compose-typescript/SKILL.md", /^( {2}version: ")[^"]+/m], ["skills/compose-typescript/SKILL.md", /^(For version )\d+\.\d+/m, `${major}.${minor}`],
  // Most folders in templates/ are parts of a project and have no package.json.
  ...templates.map((name) => `create/templates/${name}/package.json`).filter((file) => existsSync(join(root, file))).map((file) => [file, USED]),
];

let wrong = 0;
for (const [file, pattern, text = version] of files) {
  const before = await readFile(join(root, file), "utf8");
  const after = before.replace(pattern, (_, start) => start + text);
  if (before === after) continue;
  if (mode === "--check") {
    console.error(`${file} has another version than ${text}.`);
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
