/** Stops a release that would go wrong: `node scripts/check-release.mjs vscode-v0.2.0`. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (file) => readFileSync(resolve(import.meta.dirname, "..", file), "utf8");
const { version, publisher } = JSON.parse(read("package.json"));
const [, , tag] = process.argv;

const problems = [
  publisher.startsWith("PLACEHOLDER") && "The publisher in package.json is still the placeholder. PUBLISHING.md says how to get one.",
  tag !== `vscode-v${version}` && `The tag is ${tag}, but package.json has the version ${version}. The tag should be vscode-v${version}.`,
  !read("CHANGELOG.md").includes(`\n## ${version}`) && `CHANGELOG.md says nothing about ${version}.`,
].filter(Boolean);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
