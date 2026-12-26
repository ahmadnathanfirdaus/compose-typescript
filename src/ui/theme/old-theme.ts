import type { Content } from "../../framework.ts";
import { changesFromOldOptions } from "./read-old-options.ts";
import { ComposeUiTheme } from "./compose-ui-theme.ts";
import type { ColorRole } from "./theme.ts";

type BaseRole = "background" | "surface" | "surfaceVariant" | "onSurface" | "muted" | "outline" | "primary" | "onPrimary" | "secondary" | "onSecondary" | "error" | "success";
/** @deprecated Until 0.3.0. Use the `colors` of composeUiTheme(), where each one has a value for light and one for dark. */
export type Palette = Record<BaseRole, string> & Partial<Record<Exclude<ColorRole, BaseRole>, string>>;

/** @deprecated Until 0.3.0. What createApp() took as `theme` in 0.1. Use composeUiTheme() from "compose-typescript/ui". */
export interface Theme {
  light?: Partial<Palette>;
  dark?: Partial<Palette>;
  fontFamily?: string;
  headingFontFamily?: string;
  shapes?: { extraSmall?: string; small?: string; medium?: string; large?: string; extraLarge?: string };
  motion?: { fast?: string; medium?: string; slow?: string; standard?: string; emphasized?: string };
}

export interface MaterialThemeProps extends Theme {
  /** Shows this part in light or dark mode, whatever the page has. */
  mode?: "light" | "dark";
}

/** @deprecated Until 0.3.0. Use ComposeUiTheme() from "compose-typescript/ui". */
export const MaterialTheme = ({ mode, light = {}, dark = {}, ...rest }: MaterialThemeProps, content: Content): void => {
  // A color that is there for one mode only is used in both.
  const [inLight, inDark] = [{ ...dark, ...light }, { ...light, ...dark }];
  ComposeUiTheme({ ...changesFromOldOptions({ light: inLight, dark: inDark, ...rest }, () => ({ light: "", dark: "" })), mode }, content);
};
