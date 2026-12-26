import { BasicText, Column, Link, createApp } from "compose-typescript";
import { stringResource } from "./texts/layout/strings.ts";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  loadLayout: ({ locale }) => ({ address: `Street in ${locale}` }),
  layout: (page, { address }) => {
    BasicText(address);
    BasicText(stringResource("menu"), { as: "h2" });
    Link({ href: "/greeting" }, () => BasicText(stringResource("next")));
    Link({ href: "/greeting", locale: "de" }, () => BasicText("Deutsch"));
    Column({ as: "main" }, page);
  },
  i18n: { locales: ["en", "de", "id"] },
  site: { name: "Languages" },
});
