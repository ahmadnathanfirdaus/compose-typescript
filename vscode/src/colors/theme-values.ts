import { asText, edgeOf, readableOn } from "../../../src/ui/theme/color-from-accent.ts";
import { mix } from "../../../src/style/theme/color-mix.ts";
import { UI_COLORS } from "../catalog/catalog.ts";
import { isFramework, isFunction, meaningOf, nameOfKey, walk, type Node, type Source } from "../code/tree.ts";
import { colorOf, type Mode, type Rgba, type Variables } from "./css-color.ts";

/** The colors of one theme, as CSS. A pair is for light and for dark. */
export type ThemeColors = Map<string, string | [string, string]>;
/** What the themes in some files say. */
export interface Theme {
  /** "app", or the `name` in defineTheme(). Compose UI is "ui". */
  name: string;
  colors: ThemeColors;
}

const HELPERS: Record<string, (...args: any[]) => string> = { mix, asText, edgeOf, readableOn };

/** What an expression in a theme gives, as CSS: a text, `t.colors.ink`, a template, or a call of mix(). Undefined for anything else. */
const cssOf = (node: Node | undefined, theme: string, parameter?: string): string | undefined => {
  if (!node) return undefined;
  if (node.type === "Literal") return typeof node.value === "string" ? node.value : typeof node.value === "number" ? String(node.value) : undefined;
  if (isFunction(node)) return node.body.type === "BlockStatement" ? undefined : cssOf(node.body, theme, node.params[0]?.name);
  if (node.type === "MemberExpression") {
    const { object, property } = node;
    const isColor = object.type === "MemberExpression" && object.object.name === parameter && object.property.name === "colors" && !node.computed;
    return parameter && isColor ? `var(--${theme}-colors-${property.name})` : undefined;
  }
  if (node.type === "TemplateLiteral") {
    const values = node.expressions.map((e: Node) => cssOf(e, theme, parameter));
    if (values.includes(undefined)) return undefined;
    return node.quasis.map((q: Node, i: number) => q.value.cooked + (values[i] ?? "")).join("");
  }
  if (node.type === "CallExpression" && Object.hasOwn(HELPERS, node.callee.name ?? "")) {
    const values = node.arguments.map((a: Node) => (typeof a.value === "number" ? a.value : cssOf(a, theme, parameter)));
    return values.includes(undefined) ? undefined : HELPERS[node.callee.name](...values);
  }
  return undefined;
};

const propertyOf = (object: Node | undefined, name: string): Node | undefined =>
  object?.type === "ObjectExpression" ? object.properties.find((p: Node) => p.type === "Property" && nameOfKey(p) === name)?.value : undefined;

const readColors = (definition: Node, theme: string): ThemeColors => {
  const colors: ThemeColors = new Map();
  const object = propertyOf(definition, "colors");
  for (const property of object?.type === "ObjectExpression" ? object.properties : []) {
    const name = property.type === "Property" && nameOfKey(property);
    if (!name) continue;
    if (property.value.type === "ObjectExpression") {
      const [light, dark] = ["light", "dark"].map((mode) => cssOf(propertyOf(property.value, mode), theme));
      if (light && dark) colors.set(name, [light, dark]);
    } else {
      const css = cssOf(property.value, theme);
      if (css) colors.set(name, css);
    }
  }
  return colors;
};

/** Every theme that a file defines or changes. */
export const readThemes = (source: Source): Theme[] => {
  const themes: Theme[] = [];
  walk(source.ast, (node) => {
    if (node.type !== "CallExpression" || node.callee.type !== "Identifier") return;
    const [definition] = node.arguments;
    const meaning = meaningOf(source, node.callee.name);
    if (typeof meaning !== "object" || !meaning || !isFramework(meaning.source) || definition?.type !== "ObjectExpression") return;
    if (meaning.imported === "defineTheme") {
      const given = propertyOf(definition, "name");
      const name = typeof given?.value === "string" ? given.value : "app";
      themes.push({ name, colors: readColors(definition, name) });
    } else if (meaning.imported === "composeUiTheme") themes.push({ name: "ui", colors: readColors(definition, "ui") });
  });
  return themes;
};

export interface TokenUse {
  start: number;
  end: number;
  theme: string;
  color: string;
}
/** The names that stand for themes in a file: `theme` -> "app". */
export type ThemeNames = Map<string, string>;

/** `Colors.primary` and `theme.colors.ink` in the code. `names` says which variables are themes, and which hold their colors. */
export const findTokens = (source: Source, { themes, colors }: { themes: ThemeNames; colors: ThemeNames }): TokenUse[] => {
  const found: TokenUse[] = [];
  const isUi = (name: string): boolean => {
    const meaning = meaningOf(source, name);
    return typeof meaning === "object" && meaning !== null && isFramework(meaning.source) && meaning.imported === "Colors";
  };
  walk(source.ast, (node) => {
    if (node.type !== "MemberExpression" || node.computed || node.property.type !== "Identifier") return;
    const { object, property } = node;
    const color = property.name;
    if (object.type === "Identifier") {
      const theme = colors.get(object.name) ?? (isUi(object.name) ? "ui" : undefined);
      if (theme) found.push({ start: node.start, end: node.end, theme, color });
    } else if (object.type === "MemberExpression" && object.object.type === "Identifier" && object.property.name === "colors") {
      const theme = themes.get(object.object.name);
      if (theme) found.push({ start: node.start, end: node.end, theme, color });
    }
  });
  return found;
};

/** Which variables of a file are themes: `const { theme } = defineTheme(...)`, `const { colors } = theme`, and `const Colors = theme.colors`. */
export const readThemeNames = (source: Source, imported: { themes: ThemeNames; colors: ThemeNames } = { themes: new Map(), colors: new Map() }): { themes: ThemeNames; colors: ThemeNames } => {
  const themes: ThemeNames = new Map(imported.themes);
  const colors: ThemeNames = new Map(imported.colors);
  walk(source.ast, (node) => {
    if (node.type !== "VariableDeclarator" || !node.init) return;
    const { id, init } = node;
    const taken = id.type === "ObjectPattern" ? id.properties.filter((p: Node) => p.type === "Property" && p.value.type === "Identifier").map((p: Node) => [nameOfKey(p), p.value.name]) : [];
    if (init.type === "CallExpression" && init.callee.name === "defineTheme") {
      const given = propertyOf(init.arguments[0], "name");
      const name = typeof given?.value === "string" ? given.value : "app";
      for (const [key, local] of taken) if (key === "theme") themes.set(local, name);
    } else if (init.type === "Identifier" && themes.has(init.name)) {
      for (const [key, local] of taken) if (key === "colors") colors.set(local, themes.get(init.name)!);
    } else if (init.type === "MemberExpression" && init.property.name === "colors" && id.type === "Identifier" && themes.has(init.object.name)) {
      colors.set(id.name, themes.get(init.object.name)!);
    }
  });
  return { themes, colors };
};

/** Looks up colors in the themes of a project, with Compose UI underneath. */
export const createPalette = (themes: Theme[]) => {
  const byName = new Map<string, ThemeColors>([["ui", new Map(Object.entries(UI_COLORS))]]);
  for (const { name, colors } of themes) byName.set(name, new Map([...(byName.get(name) ?? []), ...colors]));
  const variables = (mode: Mode): Variables => (variable) => {
    const [, theme, color] = /^--(.+)-colors-([\w-]+)$/.exec(variable) ?? [];
    const value = byName.get(theme)?.get(color);
    return typeof value === "object" ? value[mode === "light" ? 0 : 1] : value;
  };
  return {
    /** The value in both modes, or null when it is not certain. */
    colorOf: (theme: string, color: string): Record<Mode, Rgba> | null => {
      const [light, dark] = (["light", "dark"] as const).map((mode) => colorOf(`var(--${theme}-colors-${color})`, mode, variables(mode)));
      return light && dark ? { light, dark } : null;
    },
  };
};
export type Palette = ReturnType<typeof createPalette>;
