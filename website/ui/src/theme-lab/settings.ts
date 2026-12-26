import type { ComposeUiThemeProps } from "compose-typescript/ui";
import { queryOfChanges, readColor, readWholeNumber, writeLines, type Query } from "../../../shared/theme-lab/settings-tools.ts";

/** What the page to try a theme can change. All of it fits into the address. */
export interface ThemeSettings {
  /** Six digits, without "#". */
  accent: string;
  /** Corners of keys and fields in px. The others follow in the same proportions. */
  corners: number;
  density: "comfortable" | "compact";
  /** "device" is whatever the page is. */
  mode: "device" | "light" | "dark";
}
export const DEFAULTS: ThemeSettings = { accent: "ff7a1a", corners: 9, density: "comfortable", mode: "device" };
export const MAX_CORNERS = 22;

/** Whatever the address says that makes sense. The rest keeps its default. */
export const readSettings = (query: Query): ThemeSettings => {
  const [density, mode] = [query("density"), query("mode")];
  return {
    accent: readColor(query("accent") ?? "") ?? DEFAULTS.accent,
    corners: readWholeNumber(query("corners"), MAX_CORNERS) ?? DEFAULTS.corners,
    density: density === "compact" ? density : DEFAULTS.density,
    mode: mode === "light" || mode === "dark" ? mode : DEFAULTS.mode,
  };
};
export const queryOf = (settings: ThemeSettings): string => queryOfChanges(settings, DEFAULTS);

const cornersOf = (small: number) => {
  const scaled = (part: number) => Math.round((small * part) / DEFAULTS.corners);
  return { extraSmall: scaled(6), small, medium: scaled(14), large: scaled(18), extraLarge: scaled(24) };
};
/** The changes that make this theme, for ComposeUiTheme() and composeUiTheme() alike. */
export const changesOf = ({ accent, corners, density }: ThemeSettings): Pick<ComposeUiThemeProps, "density"> & { colors?: { primary: string }; corners?: ReturnType<typeof cornersOf> } => ({
  ...(accent !== DEFAULTS.accent && { colors: { primary: `#${accent}` } }),
  ...(corners !== DEFAULTS.corners && { corners: cornersOf(corners) }),
  ...(density !== DEFAULTS.density && { density }),
});

export const codeForApp = (settings: ThemeSettings): string => {
  const lines = writeLines(changesOf(settings), "  ");
  return `import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  theme: composeUiTheme(${lines ? `{${lines}\n  }` : ""}),
});`;
};

export const codeForPart = (settings: ThemeSettings): string => {
  const lines = writeLines({ ...(settings.mode !== "device" && { mode: settings.mode }), ...changesOf(settings) }, "");
  return `import type { Content } from "compose-typescript";
import { ComposeUiTheme } from "compose-typescript/ui";

export const MyTheme = (content: Content) => ComposeUiTheme(${lines ? `{${lines}\n}` : "{}"}, content);`;
};
