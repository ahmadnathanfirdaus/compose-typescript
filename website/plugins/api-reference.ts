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

/** What a theme can change about one kind of component of a design system. */
export interface ApiLook {
  /** Its name in `components` of the theme, e.g. "button". */
  name: string;
  doc: string;
  /** Those of `shape`, `textStyle`, and `contentPadding` that it has, and what else is not a color or a part, such as `variant`. */
  options: string[];
  colors: string[];
  parts: string[];
}
/** The design systems by the id of their site, with their entry and the interface that every component adds itself to. */
const DESIGN_SYSTEMS = {
  ui: { file: "src/ui/index.ts", looks: "ComponentLooks" },
  material: { file: "src/material/index.ts", looks: "MaterialComponents" },
} as const;
export type DesignSystem = keyof typeof DESIGN_SYSTEMS;
export type ApiLooks = Record<DesignSystem, ApiLook[]>;
export interface Api {
  /** Both design systems have a Button, so a name can be there more than once. See entriesFor() in shared/content/entries-for.ts. */
  entries: ApiEntry[];
  looks: ApiLooks;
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

  /** The types of one option, where another one decides which of them it is: `value` is a text, and a list with `multiple`. */
  const joinTypes = (types: string[]): string => {
    const isPlain = types.every((type) => !/[<({"]/.test(type));
    const all = [...new Set(isPlain ? types.flatMap((type) => type.split(" | ")) : types)].filter((type) => type !== "undefined");
    if (all.length > 1 && all.every((type) => /^(?:true|false|boolean)$/.test(type))) return "boolean";
    // Without the brackets, "|" would belong to what the function returns.
    return all.length > 1 ? all.map((type) => (type.includes("=>") ? `(${type})` : type)).join(" | ") : all[0] ?? types[0];
  };
  /** One list for several ways to use a component. Only what all of them ask for is required, and the first comment says it for all. */
  const mergeOptions = (ways: ApiOption[][]): ApiOption[] => {
    const names = new Set(ways.flat().map((option) => option.name));
    return [...names].map((name) => {
      const found = ways.flatMap((options) => options.find((option) => option.name === name) ?? []);
      return { name, type: joinTypes(found.map(({ type }) => type)), required: found.length === ways.length && found.every(({ required }) => required), doc: found.find(({ doc }) => doc)?.doc ?? "" };
    });
  };

  /**
   * The options, once for each way to write them. Options are objects described in the framework. A class, a function, or a type of the
   * browser is a value and has none.
   */
  const waysOf = (type: Type): ApiOption[][] => {
    const plain = checker.getNonNullableType(type);
    if (hasFlag(plain.flags, TypeFlags.Union)) {
      // Options of which one decides what another one looks like.
      const members = (plain as Type & { getTypes(): readonly Type[] }).getTypes().map(waysOf);
      return members.every((ways) => ways.length) ? members.flat() : [];
    }
    if (!hasFlag(plain.flags, TypeFlags.Object | TypeFlags.Intersection)) return [];
    if (checker.isArrayLikeType(plain) || checker.getSignaturesOfType(plain, SignatureKind.Call).length) return [];
    const properties = checker.getPropertiesOfType(plain);
    const isDescribed = properties.every((p) => hasFlag(p.flags, SymbolFlags.Property) && p.declarations[0]?.path.includes("/src/"));
    if (!isDescribed) return [];
    if (!properties.length) return [];
    return [properties.map((p) => ({
      name: p.name,
      type: describeType(p, checker.getNonMissingTypeOfSymbol(p)),
      required: !isOptional(p),
      doc: oneLine(documentation(p)),
    }))];
  };

  const parametersOf = (type: Type): ApiParameter[] => {
    const signatures = checker.getSignaturesOfType(type, SignatureKind.Call);
    // Widget(props, content) and Widget(content) are the same widget; the longer form says everything.
    const longest = [...signatures].sort((a, b) => b.parameters.length - a.parameters.length)[0];
    const others = signatures.filter((signature) => signature !== longest && signature.parameters.length === longest.parameters.length);
    return (longest?.getParameters() ?? []).map((parameter, i) => {
      const parameterType = checker.getTypeOfSymbol(parameter);
      const own = waysOf(parameterType);
      // Slider(p) with one value and Slider(p) with two are two ways to write the same argument.
      const ways = own.length ? [...own, ...others.flatMap((other) => waysOf(checker.getTypeOfSymbol(other.getParameters()[i])))] : [];
      return {
        name: parameter.name,
        type: describeType(parameter, parameterType),
        required: !isOptional(parameter),
        options: mergeOptions(ways),
      };
    });
  };

  /** A composable that shows something returns nothing. Easings also have capital letters, but they return a number. */
  const returnsNothing = (type: Type): boolean => {
    const signatures = checker.getSignaturesOfType(type, SignatureKind.Call);
    return signatures.length > 0 && signatures.every((s) => hasFlag(s.getReturnType().flags, TypeFlags.Void));
  };

  const namesIn = (type: Type | undefined): string[] => (type ? checker.getPropertiesOfType(checker.getNonNullableType(type)).map((p) => p.name) : []);

  /** The members of the interface that every component of a design system adds itself to. */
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
      for (const exported of checker.getExportsOfModule(module)) {
        const symbol = hasFlag(exported.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(exported) : exported;
        const file = /\/(src\/.*)$/.exec(String(symbol.declarations[0]?.path ?? ""))?.[1] ?? "";
        // The main entry comes first and is the one people import from. Another thing with the same name is in another file.
        const id = `${exported.name} in ${file}`;
        if (!hasFlag(symbol.flags, SymbolFlags.Value) || found.has(id)) continue;
        const type = checker.getTypeOfSymbol(symbol);
        found.set(id, {
          name: exported.name,
          from,
          doc: documentation(symbol),
          file,
          isComponent: /^[A-Z]/.test(exported.name) && returnsNothing(type),
          parameters: parametersOf(type),
        });
      }
    }
    const looksOf = (system: DesignSystem): ApiLook[] => {
      const { file, looks: name } = DESIGN_SYSTEMS[system];
      const looks = checker.getExportsOfModule(checker.getSymbolOfSourceFile(FRAMEWORK + file)!).find((symbol) => symbol.name === name)!;
      return looksIn(checker.getDeclaredTypeOfSymbol(hasFlag(looks.flags, SymbolFlags.Alias) ? checker.getAliasedSymbol(looks) : looks));
    };
    return { entries: [...found.values()], looks: { ui: looksOf("ui"), material: looksOf("material") } };
  } finally {
    api.close();
  }
};
