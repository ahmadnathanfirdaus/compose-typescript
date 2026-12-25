import { createApp } from "compose-typescript";

export default createApp({
  rendering: "app",
  pages: import.meta.glob("./pages/**/*.ts"),
  site: { name: "Installable" },
  theme: { light: { surface: "#123456", background: "var(--not-plain)" } },
});
