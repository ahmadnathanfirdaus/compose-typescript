/**
 * Writes skills/compose-typescript/references/api/: every public name of the framework, one file per entry of package.json. The name of
 * the file is the import. Every line begins with the name it is about and is short, because search tools cut or drop long ones: a search
 * for "^Button\b" in the folder says where Button is from, what it takes, and nothing else.
 *
 *   node scripts/make-skill-api.mjs            after a change of a public name or an option
 *   node scripts/make-skill-api.mjs --check    ends with an error when a file is out of date
 */
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { SignatureKind, SymbolFlags, TypeFlags } from "typescript/sync";
import { FRAMEWORK, has, oneLine, sourceEntries, withFramework, writeOrCheck } from "./framework-api.mjs";

const FOLDER = join(FRAMEWORK, "skills/compose-typescript/references/api");
/** Written by the plugin, never by hand. */
const NOT_FOR_PEOPLE = /\/(hot|runtime)$/;
/** Longer than this, a type says less than its name. */
const LONGEST_TYPE = 160;
const LONGEST_LINE = 300;
const VALUE = /^(remember([A-Z]|$)|[a-z]\w*AsState$|(retain|produceState|collectAsState|updateTransition)$)/;
/** Options that are the same everywhere. SKILL.md says what they take. */
const COMMON = /^(modifier|shape|textStyle|contentPadding|animationSpec)$/;

/** compose-typescript/ui/date -> ui-date.md */
const fileName = (entry) => `${entry === "." ? "framework" : entry.slice(2).replaceAll("/", "-")}.md`;
const cut = (text, most = LONGEST_TYPE) => (text.length > most ? `${text.slice(0, most).replace(/\W+\w*$/, "")} …` : text);
const isPrivate = (symbol) => symbol.name.startsWith("_") || Boolean(symbol.declarations[0]?.resolve()?.modifiers?.some((m) => /^(private|protected)$/.test(m.getText())));

/** Puts parts next to each other in as few lines as fit. Every line starts with `start`. */
const inLines = (start, parts, between) => {
  const lines = [];
  for (const part of parts) {
    const last = lines.at(-1);
    if (last && last.length + between.length + part.length <= LONGEST_LINE) lines[lines.length - 1] = last + between + part;
    else lines.push(start + part);
  }
  return lines;
};

const createPrinter = ({ checker, callsOf, isOptional, isOptions }) => {
  /** Types whose options are written out where they are used. */
  const writtenOut = new Set();
  /** The name that people import, also when it stands for one of several shapes. */
  const nameOf = (type) => /^\w+/.exec(checker.typeToString(checker.getNonNullableType(type)))?.[0];

  /** The type as its author wrote it, unless a few fixed values say more. */
  const typeText = (symbol, type = checker.getTypeOfSymbol(symbol)) => {
    const node = symbol.declarations[0]?.resolve();
    const written = node && !node.parameters && node.type ? oneLine(node.type.getText()) : undefined;
    const plain = checker.getNonNullableType(type);
    // The names that `colors` and `parts` take say more than the formula that makes them.
    if (written?.startsWith("{ readonly [K in ")) return `{ ${checker.getPropertiesOfType(plain).map((p) => `${p.name}?`).join(", ")} }`;
    if (written?.includes('"')) return cut(written);
    const parts = has(plain.flags, TypeFlags.Union) ? plain.getTypes() : [plain];
    if (parts.length > 1 && parts.length <= 12 && parts.every((part) => has(part.flags, TypeFlags.StringLiteral | TypeFlags.NumberLiteral))) return parts.map((part) => checker.typeToString(part)).join(" | ");
    return cut(written ?? oneLine(checker.typeToString(type)));
  };
  /** Some options come in a few shapes, such as `multiple: true` with a list as the value. They are one list here. */
  const shapesOf = (type) => {
    const plain = checker.getNonNullableType(type);
    return has(plain.flags, TypeFlags.Union) ? plain.getTypes() : [plain];
  };
  const hasOptions = (type) => shapesOf(type).every(isOptions);
  const optionsOf = (type) => {
    const shapes = shapesOf(type).map((shape) => checker.getPropertiesOfType(shape));
    if (shapes.length > 1) {
      const names = [...new Set(shapes.flat().map((p) => p.name))];
      return names.map((name) => {
        const own = shapes.flatMap((shape) => shape.filter((p) => p.name === name));
        const mark = own.length < shapes.length || own.some(isOptional) ? "?" : "";
        return COMMON.test(name) ? `${name}?` : `${name}${mark}: ${[...new Set(own.map((p) => typeText(p)))].join(" or ")}`;
      }).sort((a, b) => Number(/^\w+\?/.test(a)) - Number(/^\w+\?/.test(b)));
    }
    const [properties] = shapes;
    return [...properties.filter((p) => !isOptional(p)), ...properties.filter(isOptional)].map((p) =>
      isOptional(p) && COMMON.test(p.name) ? `${p.name}?` : `${p.name}${isOptional(p) ? "?" : ""}: ${typeText(p)}`).filter((text) => !text.endsWith("{  }"));
  };

  /** `name(props, content): Result`, and lines with the options of `props`. A parameter that destructures its options has no name. */
  const callLines = (name, signatures) => {
    const sorted = [...signatures].sort((a, b) => b.parameters.length - a.parameters.length);
    const keysOf = (signature) => signature.getParameters().map((p) => `${p.name} ${checker.typeToString(checker.getNonNullableType(checker.getTypeOfSymbol(p)))}`);
    // Widget(content) is Widget(props, content) without its options. Text(props, content) next to Text(text, props) is something else.
    const others = sorted.slice(1).filter((s) => !keysOf(s).every((key) => keysOf(sorted[0]).includes(key)));
    const lines = oneCall(name, sorted[0], signatures);
    for (const [i, signature] of others.entries()) {
      const [call, ...details] = oneCall(name, signature, [signature]);
      if (!lines.includes(call)) lines.push(call);
      if (details.some((line) => !lines.includes(line))) lines.push(...details.map((line) => line.replace(/^\S+ \w+/, `$& (shape ${i + 2})`)));
    }
    return lines;
  };
  const oneCall = (name, longest, signatures) => {
    const details = [];
    const parameters = longest.getParameters().map((p) => {
      const type = checker.getTypeOfSymbol(p);
      const mark = isOptional(p) || signatures.some((s) => s.parameters.length < longest.parameters.length && !s.getParameters().some((other) => other.name === p.name)) ? "?" : "";
      const label = p.name.startsWith("__") ? "options" : p.name;
      if (!hasOptions(type)) return `${label}${mark}: ${typeText(p, type)}`;
      const options = optionsOf(type);
      const short = `${label}${mark}: { ${options.join("; ")} }`;
      if (short.length <= 100) return short;
      if (nameOf(type)) writtenOut.add(nameOf(type));
      details.push(...inLines(`${name} ${label}: `, options, "; "));
      return label + mark;
    });
    const result = longest.getReturnType();
    return [`${name}(${parameters.join(", ")})${has(result.flags, TypeFlags.Void) ? "" : `: ${cut(oneLine(checker.typeToString(result)))}`}`, ...details];
  };

  /** What an object or a class has: a line for each function, and the other names together. */
  const memberLines = (name, members) => {
    const functions = members.filter((p) => callsOf(checker.getTypeOfSymbol(p)).length);
    const values = members.filter((p) => !functions.includes(p)).map((p) => p.name);
    return [...inLines(`${name}: `, values, ", "), ...functions.flatMap((p) => callLines(`${name}.${p.name}`, callsOf(checker.getTypeOfSymbol(p))))];
  };

  const valueLines = (name, symbol, type) => {
    // Every chain has the same methods. They are described once, as those of Modifier.
    if (name === "ModifierChain") return ["ModifierChain = class with the methods of Modifier"];
    if (name !== "Modifier" && checker.typeToString(type) === "ModifierChain") return [`${name}: ModifierChain`];
    if (has(symbol.flags, SymbolFlags.Class)) {
      const own = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol)).filter((p) => !isPrivate(p) && p.declarations[0]?.path.includes("/src/"));
      const [first, ...rest] = callLines(name, checker.getSignaturesOfType(type, SignatureKind.Construct));
      return [`${name} = class ${first.slice(name.length).replace(/: [^:]*$/, "")}`, ...rest, ...memberLines(name, own)];
    }
    if (callsOf(type).length) return callLines(name, callsOf(type));
    if (!has(type.flags, TypeFlags.Object | TypeFlags.Intersection) || checker.isArrayLikeType(type)) return [`${name}: ${typeText(symbol, type)}`];
    // Every method of Modifier gives a Modifier again.
    return memberLines(name, checker.getPropertiesOfType(type).filter((p) => !isPrivate(p))).map((line) => line.replace(/\): ModifierChain$/, ")"));
  };

  const declaredLines = (name, symbol) => {
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const node = symbol.declarations.map((d) => d.resolve()).find((d) => d?.type || d?.members);
    if (hasOptions(type)) return inLines(`type ${name}: `, optionsOf(type), "; ");
    if (node?.members) return inLines(`type ${name}: `, node.members.map((m) => cut(oneLine(m.getText().replace(/\/\*[\s\S]*?\*\//g, "")).replace(/;$/, ""))), "; ");
    return [`type ${name} = ${cut(oneLine(node?.type?.getText() ?? checker.typeToString(type)), LONGEST_LINE)}`];
  };
  return { writtenOut, valueLines, declaredLines };
};

const KINDS = [
  ["Composables", ({ isComponent }) => isComponent],
  ["Composables that return a value", ({ isValue, name }) => isValue && VALUE.test(name)],
  ["Functions, classes, and constants", ({ isValue }) => isValue],
];
const block = (title, lines) => (lines.length ? [`## ${title}\n\n\`\`\`text\n${lines.join("\n")}\n\`\`\`\n`] : []);

const makeFiles = (reader) => {
  const { checker, exportsOf, returnsNothing } = reader;
  const { writtenOut, valueLines, declaredLines } = createPrinter(reader);
  /** Where a thing was described first. An entry may forward names of another one. */
  const seen = new Map();
  const files = {};
  for (const { entry, from, file } of sourceEntries().filter(({ entry }) => !NOT_FOR_PEOPLE.test(entry))) {
    const forwarded = new Map();
    const names = exportsOf(file).flatMap(({ name, symbol }) => {
      const id = `${name} ${symbol.declarations[0]?.path}`;
      const first = seen.get(id);
      if (first) {
        forwarded.set(first, [...(forwarded.get(first) ?? []), name]);
        return [];
      }
      seen.set(id, from);
      const isValue = has(symbol.flags, SymbolFlags.Value);
      const type = isValue && checker.getTypeOfSymbol(symbol);
      return [{ name, symbol, type, isValue, isComponent: isValue && /^[A-Z]/.test(name) && returnsNothing(type) }];
    }).sort((a, b) => (a.name < b.name ? -1 : 1));

    const left = new Set(names);
    const sections = KINDS.flatMap(([title, belongs]) => {
      const own = [...left].filter(belongs);
      own.forEach((n) => left.delete(n));
      return block(title, own.flatMap(({ name, symbol, type }) => valueLines(name, symbol, type)));
    });
    // After the others, because by now it is known which ones are written out.
    // What a theme can change about a component is what its own options `colors` and `parts` say.
    const isWrittenOut = ({ name }) => writtenOut.has(name) || (name.endsWith("Look") && names.some((n) => n.isComponent && `${n.name}Look` === name));
    const types = [...left].filter((n) => !isWrittenOut(n));
    sections.push(...block("Types", types.flatMap(({ name, symbol }) => declaredLines(name, symbol))));
    const written = [...left].filter(isWrittenOut).map(({ name }) => name);
    if (written.length) sections.push(`Types of options that are written out above: ${written.join(", ")}\n`);
    for (const [first, list] of forwarded) sections.push(`Also here, and described in \`${first}\`: ${list.sort().join(", ")}\n`);
    files[join(FOLDER, fileName(entry))] = `# ${from}\n\n${sections.join("\n") || "Nothing yet.\n"}`;
  }
  return files;
};

const files = await withFramework(makeFiles);
mkdirSync(FOLDER, { recursive: true });
const gone = readdirSync(FOLDER).filter((name) => !(join(FOLDER, name) in files));
if (!process.argv.includes("--check")) {
  for (const name of gone) rmSync(join(FOLDER, name));
} else if (gone.length) {
  console.error(`No entry for ${gone.join(", ")} any more.`);
  process.exitCode = 1;
}
writeOrCheck(files, "node scripts/make-skill-api.mjs");
