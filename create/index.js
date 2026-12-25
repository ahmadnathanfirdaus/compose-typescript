#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { TEMPLATES, createProject } from "./create-project.js";

const names = Object.keys(TEMPLATES);
const HELP = `Starts a project with compose-typescript.

  npm create compose-typescript@latest [folder] -- [--template <name>]

Templates:
${names.map((name) => `  ${name.padEnd(6)}${TEMPLATES[name]}`).join("\n")}

Without a folder or a template, it asks.`;

/** The tool that started this one, so the next steps use the same. */
const packageManager = () => /^(npm|pnpm|yarn|bun)\//.exec(process.env.npm_config_user_agent ?? "")?.[1] ?? "npm";

const ask = async (folder, template) => {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  // Ctrl+C and Ctrl+D end the question without an answer.
  terminal.on("close", () => process.exit(1));
  folder ??= (await terminal.question("Folder (my-app): ")).trim() || "my-app";
  while (!names.includes(template)) {
    if (template) console.log(`There is no template "${template}".`);
    names.forEach((name, i) => console.log(`  ${i + 1}. ${name}: ${TEMPLATES[name]}`));
    const answer = (await terminal.question("Template (1): ")).trim().toLowerCase() || "1";
    template = names[Number(answer) - 1] ?? answer;
  }
  terminal.removeAllListeners("close").close();
  return { folder, template };
};

const main = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { template: { type: "string", short: "t" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" } },
  });
  if (values.help) return console.log(HELP);
  if (values.version) return console.log(JSON.parse(await readFile(join(import.meta.dirname, "package.json"), "utf8")).version);

  let [folder] = positionals;
  let { template } = values;
  if (process.stdin.isTTY && !(folder && template)) ({ folder, template } = await ask(folder, template));
  folder ??= "my-app";
  await createProject(folder, template ?? "site");

  const tool = packageManager();
  const path = relative(process.cwd(), folder);
  const steps = [path && `cd ${/\s/.test(path) ? `"${path}"` : path}`, `${tool} install`, `${tool} run dev`].filter(Boolean);
  console.log(`\nDone. Next:\n\n${steps.map((step) => `  ${step}`).join("\n")}\n\nDocumentation: https://ahmadnathanfirdaus.github.io/compose-typescript/`);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
