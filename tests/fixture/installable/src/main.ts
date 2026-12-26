import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";

export default createApp({
  rendering: "app",
  pages: import.meta.glob("./pages/**/*.ts"),
  site: { name: "Installable" },
  theme: composeUiTheme({ colors: { surface: { light: "#123456", dark: "#24272b" }, background: { light: "var(--not-plain)", dark: "#1a1c1f" } } }),
});
