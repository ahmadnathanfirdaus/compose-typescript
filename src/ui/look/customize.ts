import type { ModifierChain } from "../../framework.ts";
import { defineLooks, type Look } from "../../building-blocks/index.ts";
import { useUiTheme } from "../theme/theme.ts";

export { lookModifier, type Look } from "../../building-blocks/index.ts";

/**
 * One look for a kind of component. Every component adds its own name next to its options:
 *
 *   declare module "../look/customize.ts" { interface ComponentLooks { button: ButtonLook } }
 */
export interface ComponentLooks {}
export type ComponentName = keyof ComponentLooks;

export const { lookFor, provideLooks, keepLooks } = defineLooks<ComponentLooks>(useUiTheme);

/**
 * For keys, whose side and text follow from their color: a background in the modifier is such a color too. Without a background
 * there is no side either.
 */
export const withModifierColor = <P extends Look<string, string> & { modifier?: ModifierChain }>(p: P): P => {
  const color = p.modifier?.declared("background-color") ?? p.modifier?.declared("background");
  if (!color || p.colors?.container || /gradient\(|url\(/.test(color)) return p;
  if (/^(none|transparent)$/.test(color)) return { ...p, colors: { edge: "transparent", ...p.colors } };
  return { ...p, colors: { ...p.colors, container: color } };
};
