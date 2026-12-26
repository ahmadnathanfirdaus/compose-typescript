import type { TextStyle } from "../text-style.ts";
import type { FontFamily } from "./fonts.ts";

/** A CSS value, or a function that makes one from other tokens of the same theme. */
export type Derived<T> = string | ((tokens: T) => string);
/** A number means px. For motion it means milliseconds. */
export type SizeValue<T> = number | Derived<T>;
/** One color, or one for light mode and one for dark mode. */
export type ColorValue<T> = Derived<T> | { light: Derived<T>; dark: Derived<T> };
export type OwnValue<T> = SizeValue<T> | ColorValue<T>;

export interface TextValue<F extends string, T> {
  /** A name from `fonts`. */
  font?: F;
  /** A number means px. "clamp(2rem, 5vw, 3.5rem)" grows with the screen. */
  size?: SizeValue<T>;
  /** 100 to 900. */
  weight?: SizeValue<T>;
  /** Height of a line. A number is a multiple of the size. */
  line?: SizeValue<T>;
  /** Room between letters, for example "-0.01em". */
  spacing?: SizeValue<T>;
}
type TextPart = keyof TextValue<string, unknown>;
export const TEXT_PARTS = { font: "fontFamily", size: "fontSize", weight: "fontWeight", line: "lineHeight", spacing: "letterSpacing" } as const satisfies
  Record<TextPart, keyof TextStyle>;
/** Styles whose parts are all functions cannot be looked into while TypeScript works out the names. */
type PartsOf<S> = unknown extends S ? Partial<Record<(typeof TEXT_PARTS)[TextPart], string>> : { readonly [P in keyof S as P extends TextPart ? (typeof TEXT_PARTS)[P] : never]: string };

type Named<N extends string> = { readonly [K in N]: string };
type NamesIn<V> = unknown extends V ? string : keyof V & string;

/** The names of a theme. Each one is a CSS variable, so it can be used wherever a CSS value can. */
export type ThemeTokens<C extends string, F extends string, S, Sp extends string, Co extends string, Sh extends string, M extends string, G> = {
  readonly colors: Named<C>;
  readonly fonts: Named<F>;
  /** For `style` of BasicText, Text, and ProvideTextStyle(). */
  readonly text: { readonly [N in keyof S]: PartsOf<S[N]> };
  readonly space: Named<Sp>;
  readonly corners: Named<Co>;
  readonly shadows: Named<Sh>;
  readonly motion: Named<M>;
} & { readonly [K in keyof G]: Named<NamesIn<G[K]>> };

export interface ThemeDefinition<C extends string, F extends string, S, Sp extends string, Co extends string, Sh extends string, M extends string, G, T> {
  /** Start of the names of its CSS variables. Two themes on one page need different ones. Default: "app" */
  name?: string;
  colors?: { [N in C]: ColorValue<T> };
  /** Font files, or only a list of families for fonts that devices have. */
  fonts?: { [N in F]: Derived<T> | FontFamily };
  text?: { [N in keyof S]: { [P in keyof S[N]]: P extends TextPart ? TextValue<NoInfer<F>, T>[P] : never } };
  space?: { [N in Sp]: SizeValue<T> };
  corners?: { [N in Co]: SizeValue<T> };
  shadows?: { [N in Sh]: Derived<T> };
  /** Durations and easings. A number means milliseconds. */
  motion?: { [N in M]: SizeValue<T> };
  /** Groups of your own: `groups: { widths: { page: 960 } }` becomes theme.widths.page. */
  groups?: { [K in keyof G]: { [N in keyof G[K]]: OwnValue<T> } };
  /** How the page looks where nothing else is said. A ThemeScope with other values applies them again for its part. */
  page?: {
    background?: NoInfer<C>;
    color?: NoInfer<C>;
    text?: NoInfer<keyof S>;
    /** Around what has the focus. Default: the text color of the system */
    ring?: NoInfer<C>;
    /** Text in empty fields. Default: a weaker version of the text color */
    placeholder?: NoInfer<C>;
    /** Text of a Link. Default: what browsers use for links */
    link?: NoInfer<C>;
    /** The bars that phones put around an installed app. Default: `background` */
    bars?: NoInfer<C>;
  };
  /**
   * For design systems. A page adds a theme by itself as soon as it uses one of the names, but leaves its own look alone. With
   * true, `page` counts then too, unless a theme that the app gave to createApp() says something else.
   */
  ownsPage?: boolean;
  /** Rules that come along with the values, for what a Modifier cannot reach, such as "dialog::backdrop{...}". */
  css?: readonly string[];
  /** @deprecated Until 0.3.0. Turns what createApp() took as `theme` in 0.1 into other values for this theme. */
  readOldOptions?: (options: any, now: (color: string) => { light: string; dark: string }) => { [group: string]: unknown };
  /** What changes for people who asked their device for more contrast. A function gets the values from before. */
  moreContrast?: ThemeChanges<NoInfer<C>, NoInfer<F>, NoInfer<S>, NoInfer<Sp>, NoInfer<Co>, NoInfer<Sh>, NoInfer<M>, NoInfer<G>, T>;
}

/** Other values for some of the names. */
export interface ThemeChanges<C extends string, F extends string, S, Sp extends string, Co extends string, Sh extends string, M extends string, G, T, Font = never> {
  colors?: { [N in C]?: ColorValue<T> };
  fonts?: { [N in F]?: Derived<T> | Font };
  text?: { [N in keyof S]?: { [P in keyof S[N]]?: P extends TextPart ? TextValue<F, T>[P] : never } };
  space?: { [N in Sp]?: SizeValue<T> };
  corners?: { [N in Co]?: SizeValue<T> };
  shadows?: { [N in Sh]?: Derived<T> };
  motion?: { [N in M]?: SizeValue<T> };
  groups?: { [K in keyof G]?: { [N in keyof G[K]]?: OwnValue<T> } };
}
