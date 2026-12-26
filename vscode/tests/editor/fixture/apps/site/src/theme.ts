import { defineTheme, mix } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";

export const { theme } = defineTheme({
  name: "shop",
  colors: {
    ink: { light: "#16211d", dark: "#eef2f0" },
    paper: { light: "#ffffff", dark: "#14181a" },
    line: (t) => mix(t.colors.ink, 15, t.colors.paper),
  },
});
export const look = composeUiTheme({ colors: { primary: { light: "#0b6b4a", dark: "#74d3a8" } } });
