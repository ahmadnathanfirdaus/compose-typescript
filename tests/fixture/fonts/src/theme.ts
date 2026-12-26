import { defineTheme } from "compose-typescript";
import bold from "./files/bold.woff2?font";
import greek from "./files/greek.woff2?font";
import italic from "./files/italic.woff2?font";
import regular from "./files/regular.woff2?font";
import title from "./files/title.woff2?font";

const LATIN = "U+0000-00FF, U+2000-206F";
export const { theme, ThemeScope } = defineTheme({
  colors: { ink: { light: "black", dark: "white" } },
  fonts: {
    text: { family: "Plain", files: [
      { src: regular, unicodeRange: LATIN }, { src: greek, unicodeRange: "U+0370-03FF" }, { src: bold, unicodeRange: LATIN }, { src: italic, unicodeRange: LATIN },
    ] },
    title: { family: "Wide", files: [title], fallback: "Georgia, serif" },
  },
  text: { title: { font: "title", size: "2rem", weight: 700 }, body: { font: "text", size: "1rem" } },
  page: { color: "ink", text: "body" },
});
