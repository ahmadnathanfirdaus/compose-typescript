import { createApp } from "compose-typescript";
import { ErrorPage } from "../shared/article/error-page.ts";
import { FrameworkLayout } from "./layout/framework-layout.ts";
import { SITE } from "./site.ts";
import { theme, themes } from "./theme/theme.ts";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => FrameworkLayout(page),
  error: (_error, retry) => ErrorPage(SITE, retry),
  site: { name: "compose-typescript", url: import.meta.env.VITE_SITE_URL },
  theme,
  themes,
});
