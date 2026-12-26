/** What the scripts that read the public names of the framework have in common: make-skill-api.mjs here, and make-catalog.mjs in vscode/. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/sync";

export const FRAMEWORK = `${resolve(import.meta.dirname, "..").replaceAll("\\", "/")}/`;

export const has = (flags, flag) => (flags & flag) !== 0;
export const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** The entries of package.json that are TypeScript: "./date" is `{ entry: "./date", from: "compose-typescript/date", file: "src/date/index.ts" }`. */
export const sourceEntries = () => {
  const { exports } = JSON.parse(readFileSync(`${FRAMEWORK}package.json`, "utf8"));
  return Object.entries(exports).flatMap(([entry, target]) =>
    target.default?.startsWith("./src/") ? [{ entry, from: `compose-typescript${entry.slice(1)}`, file: target.default.slice(2) }] : []);
};

/** Opens the framework with the TypeScript compiler, and closes it when `use` is done. */
export const withFramework = async (use) => {
  const api = new API({ cwd: FRAMEWORK });
  try {
    const { checker } = api.createSnapshot({ openProjects: [`${FRAMEWORK}tsconfig.json`] }).getProjects()[0];
    return await use(createReader(checker));
  } finally {
    api.close();
  }
};

const createReader = (checker) => {
  const original = (symbol) => (has(symbol.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(symbol) : symbol);
  const callsOf = (type) => checker.getSignaturesOfType(type, SignatureKind.Call);
  return {
    checker, original, callsOf,
    /** Everything that a file exports: the public name, and the thing it stands for. */
    exportsOf: (file) => checker.getExportsOfModule(checker.getSymbolOfSourceFile(FRAMEWORK + file)).map((symbol) => ({ name: symbol.name, symbol: original(symbol) })),
    isOptional: (symbol) => {
      const node = symbol.declarations[0]?.resolve();
      return has(symbol.flags, SymbolFlags.Optional) || Boolean(node?.questionToken ?? node?.initializer);
    },
    /** An object of options that is described in the framework. A class, a function, or a type of the browser is a value. */
    isOptions: (type) => {
      const plain = checker.getNonNullableType(type);
      if (!has(plain.flags, TypeFlags.Object | TypeFlags.Intersection) || checker.isArrayLikeType(plain) || callsOf(plain).length) return false;
      const properties = checker.getPropertiesOfType(plain);
      return properties.length > 0 && properties.every((p) => has(p.flags, SymbolFlags.Property) && p.declarations[0]?.path.includes("/src/"));
    },
    returnsNothing: (type) => callsOf(type).length > 0 && callsOf(type).every((s) => has(s.getReturnType().flags, TypeFlags.Void)),
  };
};

/** Writes generated files (path -> text). With `--check` it only says which are out of date, and ends with an error. */
export const writeOrCheck = (files, command) => {
  const old = Object.entries(files).filter(([path, text]) => !existsSync(path) || readFileSync(path, "utf8") !== text).map(([path]) => path);
  if (!process.argv.includes("--check")) {
    for (const path of old) writeFileSync(path, files[path]);
  } else if (old.length) {
    console.error(`Out of date: ${old.map((path) => relative(FRAMEWORK, path)).join(", ")}. Run: ${command}`);
    process.exitCode = 1;
  }
};
