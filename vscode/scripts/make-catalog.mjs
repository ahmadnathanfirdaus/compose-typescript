/**
 * Writes src/catalog/catalog.generated.json: every public name of the framework and of Compose UI, how it is called, and its page
 * in the documentation, plus the methods of Modifier, the colors of Compose UI, and the templates of `npm create`.
 *
 *   node scripts/make-catalog.mjs            after a change in src/, website/, or create/
 *   node scripts/make-catalog.mjs --check    ends with an error when the file is out of date
 */
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { API, SignatureKind, SymbolFlags, TypeFlags } from "typescript/sync";

const FRAMEWORK = `${resolve(import.meta.dirname, "../..").replaceAll("\\", "/")}/`;
const OUTPUT = resolve(import.meta.dirname, "../src/catalog/catalog.generated.json");

/** Where the texts of the documentation are, and the address they are shown at. */
const SITES = [
  { content: "website/content", base: "" },
  { content: "website/ui/content", base: "/ui" },
];

/** Used on every page, so counting does not find where they are explained. */
const CHOSEN = { remember: "/docs/state", rememberSaveable: "/docs/state" };
/** They name many composables and explain none. */
const NOT_ABOUT = /\/(eslint|errors|moving-from[\w-]*|compose|testing)$/;

/** Helpers for tests, for packages of components, and for the service worker. */
const INTERNAL = /testing$|\/building-blocks$|\/worker$|\/hot$|\/runtime$|\/vite$|\/eslint$/;
const VALUE = /^(remember([A-Z]|$)|[a-z]\w*AsState$|(retain|produceState|collectAsState|updateTransition)$)/;

const read = (file) => readFileSync(FRAMEWORK + file, "utf8");
const has = (flags, flag) => (flags & flag) !== 0;
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
const firstSentence = (text) => /^.*?[.!?](?=\s|$)/.exec(oneLine(text))?.[0] ?? oneLine(text);

/** Name -> address of the page about it. A page lists its components at the top; the others are found by where the text names them. */
const readPages = () => {
  const pages = SITES.flatMap(({ content, base }) => globSync(`${content}/**/*.md`, { cwd: FRAMEWORK }).sort().map((file) => {
    const path = file.replaceAll("\\", "/").slice(content.length).replace(/(\/index)?\.md$/, "");
    const text = read(file);
    return { url: base + path, text, listed: /^components:\s*(.*)$/m.exec(text)?.[1].split(/\s*,\s*/) ?? [] };
  }));
  const listed = new Map(pages.flatMap(({ url, listed: names }) => names.map((name) => [name, url])));
  const mentions = (name) => {
    const word = new RegExp(`(?<![\\w$])${name}(?![\\w$])`, "g");
    const counted = pages.filter(({ url }) => !NOT_ABOUT.test(url)).map(({ url, text }) => ({ url, count: text.match(word)?.length ?? 0 })).filter(({ count }) => count);
    return counted.sort((a, b) => b.count - a.count)[0]?.url;
  };
  // rememberCarouselState() is explained where Carousel is.
  const owner = (name) => listed.get(name.replace(/^remember/, "").replace(/State$/, ""));
  return (name) => listed.get(name) ?? CHOSEN[name] ?? owner(name) ?? mentions(name);
};

const createReader = (checker) => {
  const callsOf = (type) => checker.getSignaturesOfType(type, SignatureKind.Call);
  const isOptional = (symbol) => {
    const node = symbol.declarations[0]?.resolve();
    return has(symbol.flags, SymbolFlags.Optional) || Boolean(node?.questionToken ?? node?.initializer);
  };
  const isContent = (type) => {
    const calls = callsOf(checker.getNonNullableType(type));
    return calls.length === 1 && !calls[0].parameters.length && has(calls[0].getReturnType().flags, TypeFlags.Void);
  };
  /** What to write for a value that has to be there, until people change it. */
  const placeholder = (name, type) => {
    if (callsOf(type).length) return "() => {}";
    if (has(type.flags, TypeFlags.StringLike)) return '""';
    if (has(type.flags, TypeFlags.NumberLike)) return "0";
    return name;
  };
  const isOptions = (type) => {
    const plain = checker.getNonNullableType(type);
    if (!has(plain.flags, TypeFlags.Object | TypeFlags.Intersection) || checker.isArrayLikeType(plain) || callsOf(plain).length) return false;
    const properties = checker.getPropertiesOfType(plain);
    return properties.length > 0 && properties.every((p) => has(p.flags, SymbolFlags.Property) && p.declarations[0]?.path.includes("/src/"));
  };

  /** One entry per argument: "content", "options", or what to write there. */
  const parametersOf = (type) => {
    const longest = [...callsOf(type)].sort((a, b) => b.parameters.length - a.parameters.length)[0];
    return (longest?.getParameters() ?? []).map((parameter) => {
      const own = checker.getNonNullableType(checker.getTypeOfSymbol(parameter));
      const optional = isOptional(parameter);
      if (isContent(own) && !/^on[A-Z]/.test(parameter.name)) return { kind: "content", ...(optional && { optional }) };
      if (!isOptions(own)) return { kind: "value", text: placeholder(parameter.name, own), ...(optional && { optional }) };
      const properties = checker.getPropertiesOfType(own);
      const required = properties.filter((p) => !isOptional(p)).map((p) => `${p.name}: ${placeholder(p.name, checker.getTypeOfSymbol(p))}`);
      return {
        kind: "options", ...(optional && { optional }), ...(properties.some((p) => p.name === "modifier") && { modifier: true }),
        ...(required.length && { required: required.join(", ") }),
      };
    });
  };
  const returnsNothing = (type) => callsOf(type).length > 0 && callsOf(type).every((s) => has(s.getReturnType().flags, TypeFlags.Void));
  return { parametersOf, returnsNothing, documentation: (symbol) => checker.getDocumentationCommentOfSymbol(symbol) };
};

/** `(v: Size | Sides)` with the values that people start from. */
const FIRST_VALUES = { Size: "16", "Size | Sides": "16", number: "1", string: '""', boolean: "true" };
const firstValue = (method, parameter) => {
  const written = parameter.type ? oneLine(parameter.type.getText()) : "";
  if (method === "border" && written === "Size") return "1";
  if (/=>/.test(written) && /ModifierChain|this/.test(written)) return "(m) => m";
  return FIRST_VALUES[written] ?? /^"[^"]*"/.exec(written)?.[0] ?? "";
};

const readModifiers = (checker, main) => {
  const symbol = checker.getExportsOfModule(main).find((e) => e.name === "Modifier");
  const type = checker.getTypeOfSymbol(has(symbol.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(symbol) : symbol);
  return checker.getPropertiesOfType(type).flatMap((method) => {
    const declaration = method.declarations[0]?.resolve();
    if (!has(method.flags, SymbolFlags.Method) || declaration?.modifiers?.some((m) => /^(private|protected)$/.test(m.getText()))) return [];
    const signature = checker.getSignaturesOfType(checker.getTypeOfSymbol(method), SignatureKind.Call)[0];
    if (!signature || /^(toProps|equals|toString)$/.test(method.name)) return [];
    const parameters = (declaration.parameters ?? []).map((p) => oneLine(p.getText()));
    const needed = (declaration.parameters ?? []).filter((p) => !p.questionToken && !p.initializer && !p.dotDotDotToken).map((p) => firstValue(method.name, p));
    const start = needed.every(Boolean) ? needed.join(", ") : "";
    return [{ name: method.name, signature: `(${parameters.join(", ")})`, ...(start && { start }), doc: firstSentence(checker.getDocumentationCommentOfSymbol(method)) }];
  });
};

/** The colors of Compose UI as CSS, with var() where one is made of another. Reads the theme itself, so nothing is copied by hand. */
const readColors = async () => {
  const contents = 'export { uiTheme } from "./src/ui/theme/theme.ts"; export { themeDataOf } from "./src/style/theme/theme-data.ts";';
  // Node alone cannot run every kind of TypeScript that the framework is written in.
  const folder = mkdtempSync(join(tmpdir(), "compose-catalog-"));
  try {
    const outfile = join(folder, "theme.mjs");
    await build({ stdin: { contents, resolveDir: FRAMEWORK }, bundle: true, format: "esm", outfile, define: { "import.meta.env": "{}" } });
    const { uiTheme, themeDataOf } = await import(pathToFileURL(outfile).href);
    const prefix = "--ui-colors-";
    return Object.fromEntries([...themeDataOf(uiTheme).values].filter(([name]) => name.startsWith(prefix)).map(([name, { css }]) => [name.slice(prefix.length), css]));
  } finally {
    rmSync(folder, { recursive: true });
  }
};

const withNames = (record) => Object.fromEntries(Object.entries(record).map(([from, names]) => [from, names.sort().join(" ")]));

const makeCatalog = async () => {
  const api = new API({ cwd: FRAMEWORK });
  try {
    const project = api.createSnapshot({ openProjects: [`${FRAMEWORK}tsconfig.json`] }).getProjects()[0];
    const { checker } = project;
    const { parametersOf, returnsNothing, documentation } = createReader(checker);
    const pageOf = readPages();
    /** Composables, by name. The rest only matters for imports: entry -> names. */
    const composables = {};
    const others = {};
    const types = {};
    const seen = new Set();
    const note = (record, from, name) => (record[from] ??= []).push(name);
    const { exports } = JSON.parse(read("package.json"));
    for (const [entry, target] of Object.entries(exports)) {
      const file = target.default?.slice(2);
      if (INTERNAL.test(entry) || !file?.endsWith(".ts")) continue;
      const from = `compose-typescript${entry.slice(1)}`;
      const moved = new Set([...read(file).matchAll(/\/\*\* @deprecated .* \*\/ (?:type )?(\w+),/g)].map(([, name]) => name));
      for (const exported of checker.getExportsOfModule(checker.getSymbolOfSourceFile(FRAMEWORK + file))) {
        const { name } = exported;
        if (seen.has(name) || moved.has(name)) continue;
        seen.add(name);
        const symbol = has(exported.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(exported) : exported;
        const type = has(symbol.flags, SymbolFlags.Value) && checker.getTypeOfSymbol(symbol);
        const isComponent = type && /^[A-Z]/.test(name) && returnsNothing(type);
        if (!type || !(isComponent || VALUE.test(name))) {
          note(type ? others : types, from, name);
          // A class is a value and a type.
          if (type && has(symbol.flags, SymbolFlags.Type)) note(types, from, name);
          continue;
        }
        const page = pageOf(name);
        const parameters = isComponent && parametersOf(type);
        composables[name] = {
          from, ...(page && { page }), ...(parameters && { parameters }),
          ...(parameters && parameters.some(({ kind }) => kind === "content") && { doc: firstSentence(documentation(symbol)) }),
        };
      }
    }
    const { TEMPLATES } = await import(`${FRAMEWORK}create/create-project.js`);
    return {
      composables: Object.fromEntries(Object.entries(composables).sort(([a], [b]) => (a < b ? -1 : 1))),
      others: withNames(others), types: withNames(types),
      modifiers: readModifiers(checker, checker.getSymbolOfSourceFile(`${FRAMEWORK}src/index.ts`)),
      colors: await readColors(),
      templates: TEMPLATES,
    };
  } finally {
    api.close();
  }
};

const catalog = await makeCatalog();
const lines = (record) => Object.entries(record).map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(",\n");
const text = `{
  "composables": {\n${lines(catalog.composables)}\n  },
  "others": {\n${lines(catalog.others)}\n  },
  "types": {\n${lines(catalog.types)}\n  },
  "modifiers": [\n${catalog.modifiers.map((m) => `    ${JSON.stringify(m)}`).join(",\n")}\n  ],
  "colors": {\n${lines(catalog.colors)}\n  },
  "templates": {\n${lines(catalog.templates)}\n  }
}\n`;
if (process.argv.includes("--check")) {
  if (readFileSync(OUTPUT, "utf8") !== text) {
    console.error(`${dirname(OUTPUT)} is out of date. Run: node scripts/make-catalog.mjs`);
    process.exitCode = 1;
  }
} else {
  writeFileSync(OUTPUT, text);
  const all = Object.entries(catalog.composables);
  const without = all.filter(([, { page }]) => !page).map(([name]) => name);
  console.log(`${all.length} composables, ${catalog.modifiers.length} modifiers. No page yet: ${without.join(", ") || "none"}.`);
}
