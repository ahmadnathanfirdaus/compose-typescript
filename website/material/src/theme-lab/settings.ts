import type { MaterialThemeProps } from "compose-typescript/material";
import { queryOfChanges, readColor, readWholeNumber, writeLines, type Query } from "../../../shared/theme-lab/settings-tools.ts";

/** What the page to try a theme can change. All of it fits into the address. */
export interface ThemeSettings {
  /** Six digits, without "#". */
  primary: string;
  secondary: string;
  /** In px. */
  corners: number;
  density: "comfortable" | "compact";
  /** The words on buttons and tabs: in capital letters, or as they are written. */
  buttons: "capitals" | "written";
  /** "device" is whatever the page is. */
  mode: "device" | "light" | "dark";
}
/** The two colors are those of light mode. They are not given to the theme as long as nobody changes them, because dark mode has others. */
export const DEFAULTS: ThemeSettings = { primary: "1976d2", secondary: "9c27b0", corners: 4, density: "comfortable", buttons: "capitals", mode: "device" };
export const MAX_CORNERS = 24;

/** Whatever the address says that makes sense. The rest keeps its default. */
export const readSettings = (query: Query): ThemeSettings => {
  const mode = query("mode");
  return {
    primary: readColor(query("primary") ?? "") ?? DEFAULTS.primary,
    secondary: readColor(query("secondary") ?? "") ?? DEFAULTS.secondary,
    corners: readWholeNumber(query("corners"), MAX_CORNERS) ?? DEFAULTS.corners,
    density: query("density") === "compact" ? "compact" : DEFAULTS.density,
    buttons: query("buttons") === "written" ? "written" : DEFAULTS.buttons,
    mode: mode === "light" || mode === "dark" ? mode : DEFAULTS.mode,
  };
};
export const queryOf = (settings: ThemeSettings): string => queryOfChanges(settings, DEFAULTS);

/** The changes that make this theme, for MaterialTheme() and materialTheme() alike. */
export const changesOf = ({ primary, secondary, corners, density, buttons }: ThemeSettings) => {
  const colors = { ...(primary !== DEFAULTS.primary && { primary: `#${primary}` }), ...(secondary !== DEFAULTS.secondary && { secondary: `#${secondary}` }) };
  return {
    ...(Object.keys(colors).length && { colors }),
    ...(corners !== DEFAULTS.corners && { corners: { borderRadius: corners } }),
    ...(density !== DEFAULTS.density && { density }),
    ...(buttons !== DEFAULTS.buttons && { groups: { textTransform: { button: "none" } } }),
  } satisfies MaterialThemeProps;
};

export const codeForApp = (settings: ThemeSettings): string => {
  const lines = writeLines(changesOf(settings), "  ");
  return `import { createApp } from "compose-typescript";
import { materialBreakpoints, materialTheme } from "compose-typescript/material";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: materialTheme(${lines ? `{${lines}\n  }` : ""}),
  breakpoints: materialBreakpoints,
});`;
};

export const codeForPart = (settings: ThemeSettings): string => {
  const lines = writeLines({ ...(settings.mode !== "device" && { mode: settings.mode }), ...changesOf(settings) }, "");
  return `import type { Content } from "compose-typescript";
import { MaterialTheme } from "compose-typescript/material";

export const MyTheme = (content: Content) => MaterialTheme(${lines ? `{${lines}\n}` : "{}"}, content);`;
};
