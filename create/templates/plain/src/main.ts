import { createApp } from "compose-typescript";
import { SiteLayout } from "./layout.ts";
import { theme } from "./theme.ts";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => SiteLayout("{{name}}", page),
  theme,
});
