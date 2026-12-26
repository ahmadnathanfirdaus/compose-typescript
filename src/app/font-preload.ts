import type { ServerNode } from "../host/server.ts";
import type { StyleRegistry } from "../style/css-registry.ts";
import type { GlobalStyles } from "../style/global-styles.ts";
import { filesOf, quoted, weightDistance, type FlatFontFile } from "../style/theme/fonts.ts";
import { writeToken } from "../style/theme/token-value.ts";

/** What text gets from the elements around it, and the CSS variables that hold there. */
interface Inherited {
  family: string;
  weight: string;
  style: string;
  variables: ReadonlyMap<string, string>;
}

const BOLD = new Set(["b", "strong", "th"]);
const ITALIC = new Set(["i", "em", "cite", "dfn", "var", "address"]);
/** Of these, the letters are never drawn, or not in the font of the page. */
const SILENT = new Set(["script", "style", "template", "title", "svg"]);

const rangesOf = ({ unicodeRange }: FlatFontFile): [number, number][] =>
  (unicodeRange ?? "").split(",").filter((r) => r.trim()).map((range) => {
    const [from, to] = range.trim().replace(/^U\+/i, "").split("-");
    return [parseInt(from.replace(/\?/g, "0"), 16), parseInt((to ?? from).replace(/\?/g, "F"), 16)];
  });

/** The fonts of a page that was just made, by what its text needs: family, weight, style, and letters. */
class FontUse {
  readonly found = new Set<string>();
  private readonly families = new Map<string, { file: FlatFontFile; ranges: [number, number][] }[]>();
  private readonly tags: GlobalStyles;

  constructor(private readonly registry: StyleRegistry, globalStyles: GlobalStyles = {}) {
    this.tags = globalStyles;
    for (const { families } of registry.themes.values()) {
      for (const font of families.values()) {
        const files = filesOf(font).filter(({ src }) => !src.startsWith("data:"));
        if (files.length) this.families.set(quoted(font.family), files.map((file) => ({ file, ranges: rangesOf(file) })));
      }
    }
  }
  get isNeeded(): boolean { return this.families.size > 0; }

  private resolve(value: string, variables: ReadonlyMap<string, string>, depth = 0): string {
    if (depth > 9) return value;
    return value.replace(/var\((--[\w-]+)[^)]*\)/g, (whole, name: string) => {
      const token = this.registry.tokens.get(name);
      const text = variables.get(name) ?? (token && writeToken(token));
      return text === undefined ? whole : this.resolve(text, variables, depth + 1);
    });
  }

  private styleOf(node: ServerNode, around: Inherited): Inherited {
    const { classes = [], style = {} } = node.props;
    const css: Record<string, string> = {};
    const plain = this.tags[node.tag];
    for (const [name, value] of Object.entries(plain ?? {})) if (typeof value !== "object") css[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = String(value);
    for (const name of classes) {
      const [condition, property, value] = this.registry.declarations.get(name) ?? [];
      if (condition === "base" && property) css[property] = value!;
    }
    Object.assign(css, style);
    const own = Object.entries(css).filter(([name]) => name.startsWith("--"));
    const variables = own.length ? new Map([...around.variables, ...own]) : around.variables;
    return {
      variables,
      family: css["font-family"] ? this.resolve(css["font-family"], variables) : around.family,
      weight: css["font-weight"] ? this.resolve(css["font-weight"], variables) : BOLD.has(node.tag) ? "700" : around.weight,
      style: css["font-style"] ?? (ITALIC.has(node.tag) ? "italic" : around.style),
    };
  }

  private add(text: string, { family, weight, style }: Inherited): void {
    const files = this.families.get(/^"(?:\\.|[^"])*"/.exec(family)?.[0] ?? "");
    if (!files || !text.trim()) return;
    const wanted = weight === "bold" ? 700 : Number(weight) || 400;
    const sameStyle = files.filter(({ file }) => file.style === style);
    const usable = sameStyle.length ? sameStyle : files;
    const nearest = Math.min(...usable.map(({ file }) => weightDistance(file, wanted)));
    const letters = [...new Set(text)].map((letter) => letter.codePointAt(0)!);
    for (const { file, ranges } of usable) {
      if (weightDistance(file, wanted) !== nearest) continue;
      if (!ranges.length || letters.some((letter) => ranges.some(([from, to]) => from <= letter && letter <= to))) this.found.add(file.src);
    }
  }

  walk(node: ServerNode, around: Inherited): void {
    if (SILENT.has(node.tag) || node.props.attrs?.hidden) return;
    const here = this.styleOf(node, around);
    const { text, value, attrs } = node.props;
    if (node.children.length) for (const child of node.children) this.walk(child, here);
    else this.add(`${text ?? ""}${value ?? ""}${attrs?.placeholder ?? ""}`, here);
  }

  /** What <body> has: the look of the page, and global styles for it. */
  start(): Inherited {
    const { page } = this.registry;
    const root: Inherited = { family: "", weight: "400", style: "normal", variables: new Map() };
    const body = { tag: "body", props: { style: page }, children: [] } as unknown as ServerNode;
    const look = this.styleOf(body, root);
    const own = this.tags.body as Record<string, string> | undefined;
    return {
      ...look, ...(own?.fontFamily && { family: this.resolve(own.fontFamily, look.variables) }),
      ...(own?.fontWeight && { weight: this.resolve(String(own.fontWeight), look.variables) }),
    };
  }
}

/** Addresses of the font files that the first look at a page needs. */
export const fontsNeeded = (root: ServerNode, registry: StyleRegistry, globalStyles?: GlobalStyles): string[] => {
  const use = new FontUse(registry, globalStyles);
  if (!use.isNeeded) return [];
  const start = use.start();
  for (const child of root.children) use.walk(child, start);
  return [...use.found];
};
