import type { ThemeData } from "./theme-data.ts";

/**
 * Every theme that defineTheme() made, by name, so a page finds out by itself which one a `var(--shop-colors-ink)` belongs to.
 * Filled when the file of a theme runs, which only happens when something of it is used.
 */
export const knownThemes = new Map<string, ThemeData>();
