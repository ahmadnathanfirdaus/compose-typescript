import { Column, Modifier, createApp } from "compose-typescript";
import { theme } from "./theme.ts";

export default createApp({
  // Every page renders in the browser. Remove this line to export the pages to HTML.
  rendering: "app",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => {
    Column({
      as: "main",
      modifier: Modifier.fillMaxWidth().widthIn({ max: 560 }).margin({ horizontal: "auto" }).padding({ horizontal: 20, vertical: 40 }),
      horizontalAlignment: "stretch",
    }, page);
  },
  site: { name: "{{name}}" },
  theme,
});
