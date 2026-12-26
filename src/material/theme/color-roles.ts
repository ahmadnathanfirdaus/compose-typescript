import { Colors } from "./theme.ts";

/** The colors that `color` of a component takes. */
export type ColorName = "primary" | "secondary" | "error" | "warning" | "info" | "success";
export const COLOR_NAMES: readonly ColorName[] = ["primary", "secondary", "error", "warning", "info", "success"];

export interface ColorRole {
  /** An area in the color, such as a button. */
  main: string;
  light: string;
  /** The area while the pointer is over it. */
  dark: string;
  /** Text and icons on `main`. */
  contrastText: string;
  /** The color itself as text, an icon, or a line on the page or on paper. */
  text: string;
}
/** Every tone of a color: `colorRole("error").contrastText`. */
export const colorRole = (name: ColorName): ColorRole => ({
  main: Colors[name], light: Colors[`${name}Light`], dark: Colors[`${name}Dark`], contrastText: Colors[`${name}ContrastText`], text: Colors[`${name}Text`],
});

/** What the text of a component can have as `color`: a name, "inherit", or any CSS color. */
export type TextColor = ColorName | "textPrimary" | "textSecondary" | "textDisabled" | "inherit" | (string & {});
const NAMED: Readonly<Record<string, string>> = {
  ...Object.fromEntries(COLOR_NAMES.map((name) => [name, Colors[`${name}Text`]])),
  textPrimary: Colors.textPrimary, textSecondary: Colors.textSecondary, textDisabled: Colors.textDisabled,
};
/** Internal: the CSS of such a color. */
export const textColorOf = (color: TextColor): string => NAMED[color] ?? color;
