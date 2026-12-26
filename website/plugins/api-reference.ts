import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { API, SignatureKind, SymbolFlags, TypeFlags, type Checker, type Symbol as TsSymbol, type Type } from "typescript/sync";

/** One option of a component, as its interface says. */
export interface ApiOption {
  name: string;
  type: string;
  required: boolean;
  doc: string;
}
/** An argument that is an object of options, or a plain value. */
export interface ApiParameter {
  name: string;
  type: string;
  required: boolean;
  options: ApiOption[];
}
export interface ApiEntry {
  name: string;
  /** Where it is imported from, e.g. "compose-typescript/date". */
  from: string;
  doc: string;
  /** Path of the file in the framework, e.g. "src/ui/button/button.ts". */
  file: string;
  /** Has a capital letter and returns nothing: a composable that shows or does something. */
  isComponent: boolean;
  parameters: ApiParameter[];
}

/** What can be changed about one kind of component, from `ComponentLooks` of Compose UI. */
export interface ApiLook {
  /** Its name in ComposeUiTheme({ components }), e.g. "button". */
  name: string;
  doc: string;
  /** Those of `shape`, `textStyle`, and `contentPadding` that it has, and what else is not a color or a part. */
  options: string[];
  colors: string[];
  parts: string[];
}
export interface Api {
  entries: ApiEntry[];
  looks: ApiLook[];
}

export const FRAMEWORK = `${resolve(import.meta.dirname, "../..").replaceAll("\\", "/")}/`;

/** Entries that hold helpers for tests, for packages of components, or for the service worker, or that apps never import by hand. */
const INTERNAL_ENTRIES = /testing$|\/building-blocks$|\/worker$|\/hot$|\/runtime$/;

/** "./date" becomes "compose-typescript/date". */
export const publicEntries = (): { from: string; file: string }[] => {
  const { exports } = JSON.parse(readFileSync(`${FRAMEWORK}package.json`, "utf8")) as { exports: Record<string, { default: string }> };
  return Object.entries(exports).flatMap(([name, { default: file }]) =>
    // Tools for building, such as "./vite", are outside of src and have no components.
    INTERNAL_ENTRIES.test(name) || !file.startsWith("./src/") ? [] : [{ from: `compose-typescript${name.slice(1)}`, file: file.slice(2) }]);
};

/** Names that an old entry still gives. They are described where they are now. */
const movedNames = (file: string): Set<string> =>
  new Set([...readFileSync(FRAMEWORK + file, "utf8").matchAll(/\/\*\* @deprecated .* \*\/ (?:type )?(\w+),/g)].map(([, name]) => name));

/** Comments end up in one line of a table, so line breaks inside them are only noise. */
const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim();

const hasFlag = (flags: number, flag: number): boolean => (flags & flag) !== 0;

const createReader = (checker: Checker) => {
  const documentation = (symbol: TsSymbol): string => checker.getDocumentationCommentOfSymbol(symbol).trim();

  /** The type as its author wrote it, because `ModifierChain` says more than everything that it stands for. */
  const writtenType = (symbol: TsSymbol): string | undefined => {
    const node = symbol.declarations[0]?.resolve() as { type?: { getText(): string }; parameters?: unknown } | undefined;
    return node && !node.parameters && node.type ? oneLine(node.type.getText()) : undefined;
  };

  /** More values than this say less than their name does, as with the names of all HTML tags. */
  const MAX_VALUES = 10;

  /** `ButtonVariant` alone does not help anyone, so a name for a few fixed values is replaced by those values. */
  const literalValues = (type: Type): string | undefined => {
    const parts = hasFlag(type.flags, TypeFlags.Union) ? (type as Type & { getTypes(): readonly Type[] }).getTypes() : [type];
    const values = parts.filter((part) => !hasFlag(part.flags, TypeFlags.Undefined));
    if (!values.length || values.length > MAX_VALUES || !values.every((part) => hasFlag(part.flags, TypeFlags.StringLiteral | TypeFlags.NumberLiteral))) return undefined;
    return values.map((part) => checker.typeToString(part)).join(" | ");
  };

  const describeType = (symbol: TsSymbol, type: Type): string => {
    const written = writtenType(symbol);
    // The names that `colors` and `parts` take say more than the formula that makes them.
    if (written?.startsWith("{ readonly [K in ")) return `{ ${checker.getPropertiesOfType(checker.getNonNullableType(type)).map((p) => `${p.name}?`).join(", ")} }`;
    // Values that are written out are in the order of their author; the compiler sorts them.
    if (written?.includes('"')) return written;
    return literalValues(type) ?? written ?? oneLine(checker.typeToString(type));
  };

  const isOptional = (symbol: TsSymbol): boolean => {
    const node = symbol.declarations[0]?.resolve() as { questionToken?: unknown; initializer?: unknown } | undefined;
    return hasFlag(symbol.flags, SymbolFlags.Optional) || Boolean(node?.questionToken ?? node?.initializer);
  };

  /** Options are objects described in the framework. A class, a function, or a type of the browser is a value. */
  const optionsOf = (type: Type): ApiOption[] => {
    const plain = checker.getNonNullableType(type);
    if (hasFlag(plain.flags, TypeFlags.Union)) {
      // Options of which one decides what another one looks like: every member has them, and the first says it for all.
      const members = (plain as Type & { getTypes(): readonly Type[] }).getTypes().map(optionsOf);
      return members.every((options) => options.length) ? [...new Map(members.flat().toReversed().map((option) => [option.name, option])).values()].toReversed() : [];
    }
    if (!hasFlag(plain.flags, TypeFlags.Object | TypeFlags.Intersection)) return [];
    if (checker.isArrayLikeType(plain) || checker.getSignaturesOfType(plain, SignatureKind.Call).length) return [];
    const properties = checker.getPropertiesOfType(plain);
    const isDescribed = properties.every((p) => hasFlag(p.flags, SymbolFlags.Property) && p.declarations[0]?.path.includes("/src/"));
    if (!isDescribed) return [];
    return properties.map((p) => ({
      name: p.name,
      type: describeType(p, checker.getNonMissingTypeOfSymbol(p)),
      required: !isOptional(p),
      doc: oneLine(documentation(p)),
    }));
  };

  const parametersOf = (type: Type): ApiParameter[] => {
    const signatures = checker.getSignaturesOfType(type, SignatureKind.Call);
    // Widget(props, content) and Widget(content) are the same widget; the longer form says everything.
    const longest = [...signatures].sort((a, b) => b.parameters.length - a.parameters.length)[0];
    return (longest?.getParameters() ?? []).map((parameter) => {
      const parameterType = checker.getTypeOfSymbol(parameter);
      return {
        name: parameter.name,
        type: describeType(parameter, parameterType),
        required: !isOptional(parameter),
        options: optionsOf(parameterType),
      };
    });
  };

  /** A composable that shows something returns nothing. Easings also have capital letters, but they return a number. */
  const returnsNothing = (type: Type): boolean => {
    const signatures = checker.getSignaturesOfType(type, SignatureKind.Call);
    return signatures.length > 0 && signatures.every((s) => hasFlag(s.getReturnType().flags, TypeFlags.Void));
  };

  const namesIn = (type: Type | undefined): string[] => (type ? checker.getPropertiesOfType(checker.getNonNullableType(type)).map((p) => p.name) : []);

  /** The members of the interface that every component of Compose UI adds itself to. */
  const looksIn = (type: Type): ApiLook[] => checker.getPropertiesOfType(type).map((symbol) => {
    const options = checker.getPropertiesOfType(checker.getTypeOfSymbol(symbol));
    const typeOf = (name: string) => { const option = options.find((o) => o.name === name); return option && checker.getTypeOfSymbol(option); };
    return {
      name: symbol.name, doc: oneLine(documentation(symbol)), colors: namesIn(typeOf("colors")), parts: namesIn(typeOf("parts")),
      options: options.map((o) => o.name).filter((name) => name !== "colors" && name !== "parts"),
    };
  });

  return { documentation, parametersOf, returnsNothing, looksIn };
};

/** Reads every public name of the framework with the TypeScript compiler, so the tables cannot say something else than the types. */
export const readApi = (): Api => {
  const api = new API({ cwd: FRAMEWORK });
  try {
    const config = `${FRAMEWORK}tsconfig.json`;
    const project = api.createSnapshot({ openProjects: [config] }).getProjects()[0];
    if (!project) throw new Error(`Could not open ${config}`);
    const { checker } = project;
    const { documentation, parametersOf, returnsNothing, looksIn } = createReader(checker);
    const found = new Map<string, ApiEntry>();

    for (const { from, file } of publicEntries()) {
      const module = checker.getSymbolOfSourceFile(FRAMEWORK + file);
      if (!module) throw new Error(`${file} exports nothing`);
      const moved = movedNames(file);
      for (const exported of checker.getExportsOfModule(module)) {
        const symbol = hasFlag(exported.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(exported) : exported;
        // The main entry comes first and is the one people import from.
        if (!hasFlag(symbol.flags, SymbolFlags.Value) || found.has(exported.name) || moved.has(exported.name)) continue;
        const type = checker.getTypeOfSymbol(symbol);
        found.set(exported.name, {
          name: exported.name,
          from,
          doc: documentation(symbol),
          file: /\/(src\/.*)$/.exec(String(symbol.declarations[0]?.path ?? ""))?.[1] ?? "",
          isComponent: /^[A-Z]/.test(exported.name) && returnsNothing(type),
          parameters: parametersOf(type),
        });
      }
    }
    const ui = checker.getExportsOfModule(checker.getSymbolOfSourceFile(`${FRAMEWORK}src/ui/index.ts`)!);
    const looks = ui.find((symbol) => symbol.name === "ComponentLooks")!;
    return { entries: [...found.values()], looks: looksIn(checker.getDeclaredTypeOfSymbol(hasFlag(looks.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(looks) : looks)) };
  } finally {
    api.close();
  }
};
