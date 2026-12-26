#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { DEFAULTS, DESIGNS, TEMPLATES, checkChoice, createProject, hasDesign } from "./create-project.js";

const list = (options) => Object.entries(options).map(([name, text]) => `  ${name.padEnd(12)}${text}`).join("\n");
const HELP = `Starts a project with compose-typescript.

  npm create compose-typescript@latest [folder] -- [--template <name>] [--design <name>]

Templates:
${list(TEMPLATES)}

Designs, for a website or an app:
${list(DESIGNS)}

What is left out is asked for. Where nobody can answer, it is --template ${DEFAULTS.template} --design ${DEFAULTS.design}.`;

/** The tool that started this one, so the next steps use the same. */
const packageManager = () => /^(npm|pnpm|yarn|bun)\//.exec(process.env.npm_config_user_agent ?? "")?.[1] ?? "npm";

/** A question with numbers. Enter takes the first one, and a name is as good as its number. */
const choose = async (terminal, question, options) => {
  const names = Object.keys(options);
  console.log(`\n${question}`);
  names.forEach((name, i) => console.log(`  ${i + 1}. ${name}: ${options[name]}`));
  for (;;) {
    const answer = (await terminal.question("Number (1): ")).trim().toLowerCase() || "1";
    const chosen = names[Number(answer) - 1] ?? answer;
    if (names.includes(chosen)) return chosen;
    console.log(`"${answer}" is none of them.`);
  }
};

/** Asks for what was not said on the command line. */
const ask = async ({ folder, template, design }) => {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  // Ctrl+C and Ctrl+D end the question without an answer.
  terminal.on("close", () => process.exit(1));
  folder ??= (await terminal.question("Folder (my-app): ")).trim() || "my-app";
  template ??= await choose(terminal, "What do you want to make?", TEMPLATES);
  if (hasDesign(template)) design ??= await choose(terminal, "Which design?", DESIGNS);
  terminal.removeAllListeners("close").close();
  return { folder, template, design };
};

const main = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      template: { type: "string", short: "t" }, design: { type: "string", short: "d" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" },
    },
  });
  if (values.help) return console.log(HELP);
  if (values.version) return console.log(JSON.parse(await readFile(join(import.meta.dirname, "package.json"), "utf8")).version);

  const given = { folder: positionals[0], template: values.template, design: values.design };
  checkChoice(given);
  const { folder = "my-app", ...choice } = process.stdin.isTTY ? await ask(given) : given;
  await createProject(folder, choice);

  const tool = packageManager();
  const path = relative(process.cwd(), folder);
  const steps = [path && `cd ${/\s/.test(path) ? `"${path}"` : path}`, `${tool} install`, `${tool} run dev`].filter(Boolean);
  console.log(`\nDone. Next:\n\n${steps.map((step) => `  ${step}`).join("\n")}\n\nDocumentation: https://ahmadnathanfirdaus.github.io/compose-typescript/`);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
