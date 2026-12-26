import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { checkComposables } from "../../src/code/compiler.ts";
import { applyEdits } from "../../src/code/edits.ts";
import { addImports } from "../../src/code/imports.ts";
import { importsOf, SNIPPETS } from "../../src/snippets/snippets.ts";
import { FRAMEWORK, sourceOf } from "./helpers.ts";

/** What is there after pressing Tab until the end. */
const filled = (body: string): string => {
  const values = new Map<string, string>();
  const text = body.replace(/\$\{(\d):([^{}]*)\}/g, (_, number, value) => {
    values.set(number, value);
    return `$${number}`;
  });
  return text.replace(/\$(\d)/g, (_, number) => values.get(number) ?? "");
};

const OPTIONS = {
  target: "ES2022", module: "ESNext", moduleResolution: "Bundler", lib: ["ES2023", "DOM", "DOM.Iterable"], types: [], strict: true, noEmit: true, skipLibCheck: true,
  allowImportingTsExtensions: true,
  paths: Object.fromEntries([["", "framework"], ["/ui", "ui/index"], ["/testing", "testing/index"], ["/network", "network/index"]].map(([entry, file]) => [`compose-typescript${entry}`, [`${FRAMEWORK}/src/${file}.ts`]])),
};

it("every snippet is right for TypeScript, and has no hint", { timeout: 60_000 }, () => {
  // Inside of this folder, so that "vitest" is found. Every run writes the same files again.
  const folder = join(import.meta.dirname, "../.snippets");
  mkdirSync(folder, { recursive: true });
  for (const snippet of SNIPPETS) {
    const body = filled(snippet.body);
    const code = applyEdits(body, addImports(sourceOf(body), importsOf(snippet)));
    expect(checkComposables(sourceOf(code).ast, code), snippet.prefix).toEqual([]);
    const help = snippet.prefix === "cpageload" ? "\ndeclare const find: (slug: string, signal: AbortSignal) => Promise<{ title: string } | null>;\n" : "";
    writeFileSync(join(folder, `${snippet.prefix}.ts`), code + help);
  }
  writeFileSync(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: OPTIONS, include: SNIPPETS.map(({ prefix }) => `${prefix}.ts`) }));
  let output = "";
  try {
    execFileSync(process.execPath, [join(FRAMEWORK, "node_modules/typescript/bin/tsc"), "-p", folder], { encoding: "utf8" });
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }
  // Only the snippets count here, and not the framework itself.
  expect(output.split("\n").filter((line) => line.includes(".snippets"))).toEqual([]);
});
