import { Modifier, createApp } from "compose-typescript";
import { AppBar, Container, CssBaseline, Toolbar, Typography, materialBreakpoints } from "compose-typescript/material";
import { theme } from "./theme.ts";

export default createApp({
  // Every page renders in the browser. Remove this line to export the pages to HTML.
  rendering: "app",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => {
    CssBaseline();
    AppBar({ position: "sticky" }, () => Toolbar(() => Typography("{{name}}", { variant: "h6", as: "span" })));
    Container({ as: "main", maxWidth: "sm", modifier: Modifier.padding({ vertical: 32 }) }, page);
  },
  site: { name: "{{name}}" },
  theme,
  breakpoints: materialBreakpoints,
});
