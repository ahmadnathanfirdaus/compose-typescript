#!/usr/bin/env node
import { migrate } from "./migrate.js";

const HELP = `Usage: npx compose-typescript migrate [folder] [--check]

  Changes an app from 0.1 to the imports and CSS variables of 0.2, where components with a look are in
  "compose-typescript/ui". Nothing else in the files is touched. Prints what it changed, and what is left to do by hand.

  folder    Where to look, including the folders inside. Default: this folder
  --check   Only says what would change, and ends with an error if that is anything
`;

const [command, ...rest] = process.argv.slice(2);
const unknown = rest.find((option) => option.startsWith("-") && option !== "--check");
if (command !== "migrate" || unknown) {
  if (unknown) console.error(`There is no option ${unknown}.\n`);
  console.log(HELP);
  process.exitCode = !unknown && [undefined, "help", "--help", "-h"].includes(command) ? 0 : 1;
} else {
  const isCheck = rest.includes("--check");
  try {
    const { changed, notes } = await migrate(rest.find((option) => !option.startsWith("-")) ?? ".", { write: !isCheck });
    for (const { file, changes } of changed) console.log(`${file}\n${changes.map((change) => `  ${change}`).join("\n")}`);
    if (notes.length) console.log(`\nTo do by hand:\n${notes.map(({ file, line, text }) => `  ${file}:${line}  ${text}`).join("\n")}`);
    const files = `${changed.length} ${changed.length === 1 ? "file" : "files"}`;
    console.log(changed.length ? `\n${files} ${isCheck ? "would change" : "changed"}.` : notes.length ? "" : "Nothing to change.");
    if (isCheck && (changed.length || notes.length)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
