import { createApp } from "compose-typescript";
import { SiteLayout } from "./layout/site-layout.ts";
import { ErrorPage } from "./article/error-page.ts";
import { theme } from "./theme/theme.ts";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => SiteLayout(page),
  error: (_error, retry) => ErrorPage(retry),
  site: { name: "compose-typescript", url: import.meta.env.VITE_SITE_URL },
  theme,
});
