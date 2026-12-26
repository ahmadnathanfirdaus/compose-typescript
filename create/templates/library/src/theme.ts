import { defineTheme } from "compose-typescript";

/** The name goes in front of every CSS variable, so it has to differ from those of other packages. */
const { theme, ThemeScope } = defineTheme({
  name: "rating",
  colors: {
    star: { light: "#b45309", dark: "#fbbf24" },
    // Follows the text around it, because nobody knows what the page looks like.
    empty: "color-mix(in srgb, currentColor 55%, transparent)",
  },
  space: { around: 8 },
});

/** For the whole app: `createApp({ themes: [copyTheme(ratingTheme, { colors: { star: "crimson" } })] })`. */
export const ratingTheme = theme;
/** For a part of a page: `RatingThemeScope({ colors: { star: "crimson" } }, () => { ... })`. */
export const RatingThemeScope = ThemeScope;
