import type { ComposeUiThemeProps } from "compose-typescript/ui";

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

/** "#1F5", "1f5fd0", and "#1f5fd0" are colors that people type. null for anything else. */
export const readAccent = (text: string): string | null => {
  const digits = /^\s*#?((?:[\da-f]{3}){1,2})\s*$/i.exec(text)?.[1].toLowerCase();
  if (!digits) return null;
  return digits.length === 3 ? digits.replace(/./g, "$&$&") : digits;
};

/** Whatever the address says that makes sense. The rest keeps its default. */
export const readSettings = (query: (name: string) => string | null): ThemeSettings => {
  const corners = Number(query("corners") || NaN);
  const [density, mode] = [query("density"), query("mode")];
  return {
    accent: readAccent(query("accent") ?? "") ?? DEFAULTS.accent,
    corners: Number.isInteger(corners) && corners >= 0 && corners <= MAX_CORNERS ? corners : DEFAULTS.corners,
    density: density === "compact" ? density : DEFAULTS.density,
    mode: mode === "light" || mode === "dark" ? mode : DEFAULTS.mode,
  };
};
/** Only what differs, e.g. "?accent=1f5fd0&density=compact". Empty for the theme as it comes. */
export const queryOf = (settings: ThemeSettings): string => {
  const changed = (Object.keys(DEFAULTS) as (keyof ThemeSettings)[]).filter((name) => settings[name] !== DEFAULTS[name]);
  return changed.length ? `?${new URLSearchParams(changed.map((name) => [name, String(settings[name])]))}` : "";
};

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

const write = (value: unknown): string =>
  typeof value === "object" ? `{ ${Object.entries(value!).map(([name, each]) => `${name}: ${write(each)}`).join(", ")} }` : JSON.stringify(value);
const writeLines = (options: object, indent: string): string => Object.entries(options).map(([name, value]) => `\n${indent}  ${name}: ${write(value)},`).join("");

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
