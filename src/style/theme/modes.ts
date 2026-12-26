/**
 * Light and dark are two switches that are inherited. The one of the current mode is `initial`, so the fallback of var() is used.
 * The other one is empty and leaves nothing. This works for every property, and in every part of a page.
 */
const LIGHT = "--k-light:initial;--k-dark: ";
const DARK = "--k-light: ;--k-dark:initial";

export const byMode = (light: string, dark: string): string => `var(--k-light,${light}) var(--k-dark,${dark})`;

export const MODE_ATTRIBUTE = "data-k-mode";

/** Paper is white, and browsers leave out backgrounds when they print. */
const important = (css: string) => css.split(";").map((d) => `${d}!important`).join(";");

/** The color mode of the page, and of every part with one of its own. */
export const MODE_CSS =
  `:root{color-scheme:light dark;${LIGHT}}@media (prefers-color-scheme:dark){:root{${DARK}}}` +
  `:root[data-theme=light],[${MODE_ATTRIBUTE}=light]{color-scheme:light;${LIGHT}}` +
  `:root[data-theme=dark],[${MODE_ATTRIBUTE}=dark]{color-scheme:dark;${DARK}}` +
  `@media print{:root,[${MODE_ATTRIBUTE}]{${important(`color-scheme:light;${LIGHT}`)}}}`;

/** The switches as inline styles, for a copy of an element that is shown elsewhere. */
export const switchesOf = (mode: string | undefined): Record<string, string> =>
  mode === "dark" ? { "--k-light": " ", "--k-dark": "initial" } : mode === "light" ? { "--k-light": "initial", "--k-dark": " " } : {};
