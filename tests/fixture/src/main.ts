import { createApp } from "compose-typescript";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts", { eager: true }),
  i18n: { locales: ["id", "en"] },
  site: { name: "Fixture", url: "https://fixture.test" },
});
