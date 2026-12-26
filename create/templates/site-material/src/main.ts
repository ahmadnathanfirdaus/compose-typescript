import { createApp } from "compose-typescript";
import { materialBreakpoints } from "compose-typescript/material";
import { SiteLayout } from "./layout.ts";
import { theme } from "./theme.ts";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => SiteLayout("{{name}}", page),
  theme,
  breakpoints: materialBreakpoints,
});
