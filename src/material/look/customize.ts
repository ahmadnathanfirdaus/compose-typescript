import { defineLooks } from "../../building-blocks/index.ts";
import { useMaterialTheme } from "../theme/theme.ts";

export { lookModifier, type Look } from "../../building-blocks/index.ts";

/**
 * What a theme can say about a kind of component: its look, and what its options are when nobody gives them. Every component adds its
 * own name next to its options:
 *
 *   declare module "../look/customize.ts" { interface MaterialComponents { button: ButtonDefaults } }
 */
export interface MaterialComponents {}
export type MaterialComponentName = keyof MaterialComponents;

export const { lookFor, provideLooks, keepLooks } = defineLooks<MaterialComponents>(useMaterialTheme);
