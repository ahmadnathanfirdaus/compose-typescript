import { nameOfKey, walk, type Node, type Source } from "../code/tree.ts";
import { colorOf, isNamedColor, type Rgba } from "./css-color.ts";

/** A color that is written in a text, such as the last part of "1px solid #ccc". */
export interface WrittenColor {
  start: number;
  end: number;
  color: Rgba;
}

const COLOR = /#[\da-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\((?!from\b)[^()]*\)/gi;
/** "#add" may also be the end of an address. */
const ADDRESS = /^(href|src|url|to|path|id|key|as|text|label|title|alt)$/i;
/** "red" is a color for these, and a word everywhere else. */
const TAKES_COLOR = /(color|background|fill|stroke|tint|scrim|light|dark)$/i;

/** The property or function that a text is for: `background` for `Modifier.background("red")`. */
const ownerOf = ({ parentOf }: Source, node: Node): string => {
  const parent = parentOf(node);
  if (parent?.type === "Property") return nameOfKey(parent) ?? "";
  if (parent?.type !== "CallExpression") return "";
  const { callee } = parent;
  return callee.type === "MemberExpression" ? (callee.property.name ?? "") : (callee.name ?? "");
};

export const findColors = (source: Source): WrittenColor[] => {
  const found: WrittenColor[] = [];
  walk(source.ast, (node) => {
    if (node.type === "ImportDeclaration" || /^TS(LiteralType|TypeAlias|Interface)/.test(node.type)) return false;
    const isText = node.type === "Literal" && typeof node.value === "string";
    if (!isText && node.type !== "TemplateElement") return;
    const text = source.code.slice(node.start, node.end);
    if (isText && isNamedColor(node.value)) {
      const color = TAKES_COLOR.test(ownerOf(source, node)) && colorOf(node.value);
      if (color) found.push({ start: node.start + 1, end: node.end - 1, color });
      return;
    }
    if (!/[#(]/.test(text) || (isText && ADDRESS.test(ownerOf(source, node)))) return;
    for (const { 0: written, index } of text.matchAll(COLOR)) {
      const color = colorOf(written);
      if (color) found.push({ start: node.start + index, end: node.start + index + written.length, color });
    }
  });
  return found.sort((a, b) => a.start - b.start);
};
