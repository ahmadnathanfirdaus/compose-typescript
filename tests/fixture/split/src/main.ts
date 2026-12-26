import { Column, Link, createApp } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export default createApp<{ year: number }>({
  pages: import.meta.glob("./pages/**/*.ts"),
  loadLayout: () => ({ year: 2026 }),
  layout: (page, { year }) => {
    Link({ href: "/about" }, () => Text("About"));
    Column({ as: "main" }, page);
    Text(`Footer ${year}`, { as: "footer" });
  },
  i18n: { locales: ["en", "id"] },
  site: { name: "Split", url: "https://split.test" },
});
