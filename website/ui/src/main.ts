import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";
import { ErrorPage } from "../../shared/article/error-page.ts";
import { docsTheme } from "../../shared/theme.ts";
import { UiLayout } from "./layout/ui-layout.ts";

/** The look as it comes, without a change, because that is what these pages are about. */
export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => UiLayout(page),
  error: (_error, retry) => ErrorPage(retry),
  site: { name: "Compose UI for compose-typescript", url: import.meta.env.VITE_SITE_URL },
  theme: composeUiTheme(),
  themes: [docsTheme],
});
