import { defaultDark, defaultLight, defaultMotion, defaultShapes, DERIVED, kebab, type Palette, type Theme } from "./theme.ts";

const declare = (prefix: string, values: Record<string, string>) =>
  Object.entries(values).map(([name, v]) => `--k-${prefix}${kebab(name)}:${v}`).join(";");
const variables = (palette: Palette, scheme: "light" | "dark") =>
  `${declare("", palette)};color-scheme:${scheme}`;

/** Only what differs. */
const changes = (palette: Palette, from: Palette) =>
  declare("", Object.fromEntries(Object.entries(palette).filter(([role, v]) => from[role as keyof Palette] !== v)));

const RESET =
  `*,*::before,*::after{box-sizing:border-box}` +
  `body,h1,h2,h3,h4,h5,h6,p,ul,ol,dl,dd,figure,blockquote,fieldset,legend{margin:0;padding:0}` +
  `h1,h2,h3,h4,h5,h6{font:inherit}ul,ol{list-style:none}fieldset{border:0;min-width:0}` +
  `button,input,textarea,select{font:inherit;color:inherit}img,video,svg,iframe{max-width:100%;display:block}img,video{height:auto}iframe{border:0}` +
  // Browsers use the same gray for light and dark fields, which is hard to read on both.
  `::placeholder{color:var(--k-muted);opacity:1}` +
  `table{border-collapse:collapse;width:100%}summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}`;

const HELPERS =
  `.k-box>*,.k-box>[data-k-through]>*{grid-area:stack}` +
  `:focus-visible{outline:2px solid var(--k-primary);outline-offset:2px}` +
  `details[open]>summary>[data-k-chevron]{rotate:180deg}[data-k-chevron]{transition:rotate .15s ease}` +
  `main:focus{outline:none}[hidden]{display:none!important}` +
  `dialog{border:0;padding:0;color:inherit;background:none;max-width:none;max-height:none}` +
  // Shown above the page, but still a child of the button it was written in, which may not take the pointer at the moment.
  `dialog,[popover]{pointer-events:auto}` +
  `dialog::backdrop{background:rgb(0 0 0/.5)}html:has(dialog[open]){overflow:hidden}`;

/** For people who asked their device for more contrast: quiet text gets closer to normal text, and every line can be seen. */
const strong = (palette: Palette): Palette =>
  ({ ...palette, muted: `color-mix(in oklab, ${palette.muted} 35%, ${palette.onSurface})`, outline: palette.muted, outlineVariant: palette.muted });

// Animations only run when the user has not asked for reduced motion.
const MOTION =
  `@keyframes k-enter{from{opacity:0;translate:0 8px}}@keyframes k-leave{to{opacity:0;translate:0 8px}}` +
  `@keyframes k-reveal{from{opacity:0;translate:0 24px}}@keyframes k-slide{from{translate:100% 0}}` +
  `@keyframes k-pulse{50%{opacity:.5}}@keyframes k-spin{to{rotate:360deg}}` +
  `@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}` +
  `[data-k-motion=enter]{animation:k-enter .18s ease-out}[data-k-motion=leave]{animation:k-leave .18s ease-in forwards}` +
  `[data-k-motion=pulse]{animation:k-pulse 1.6s ease-in-out infinite}[data-k-motion=spin]{animation:k-spin .8s linear infinite}` +
  `[data-k-motion=slide]{animation:k-slide .22s ease-out}` +
  `@supports (animation-timeline:view()){[data-k-reveal]{animation:k-reveal ease-out both;animation-timeline:view();animation-range:entry 0% entry 60%}}}`;

/** Base CSS of an app: reset, theme variables, and built-in animations. */
export const buildBaseCss = (theme: Theme = {}): string => {
  const light = { ...defaultLight, ...theme.light };
  const dark = { ...defaultDark, ...theme.dark };
  const forModes = (l: string, d: string) =>
    `:root{${l}}@media (prefers-color-scheme:dark){:root{${d}}}:root[data-theme=light]{${l}}:root[data-theme=dark]{${d}}`;
  const shared = [
    declare("", DERIVED), declare("shape-", { ...defaultShapes, ...theme.shapes }), declare("motion-", { ...defaultMotion, ...theme.motion }),
  ].join(";");
  const body = theme.fontFamily ?? "system-ui,sans-serif";
  return `@layer k.reset{${RESET}` +
    `:root{--k-font-body:${body};--k-font-heading:${theme.headingFontFamily ?? body};${shared}}` +
    forModes(variables(light, "light"), variables(dark, "dark")) +
    `@media (prefers-contrast:more){${forModes(changes(strong(light), light), changes(strong(dark), dark))}}` +
    `body{background:var(--k-background);color:var(--k-on-surface);font-family:var(--k-font-body);line-height:1.5}` +
    `${HELPERS}${MOTION}}`;
};
