import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";
import { ErrorPage } from "../../shared/article/error-page.ts";
import { composeUiDocsTheme } from "../../shared/compose-ui/docs-theme.ts";
import { UiLayout } from "./layout/ui-layout.ts";
import { SITE } from "./site.ts";

/** The look as it comes, without a change, because that is what these pages are about. */
export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => UiLayout(page),
  error: (_error, retry) => ErrorPage(SITE, retry),
  site: { name: "Compose UI for compose-typescript", url: import.meta.env.VITE_SITE_URL },
  theme: composeUiTheme(),
  themes: [composeUiDocsTheme],
});
