import { Column, Element, Modifier, lazyComposable } from "compose-typescript";
import { CodeBlock, Colors, ComposeUiTheme, Shapes, Skeleton, Text } from "compose-typescript/ui";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { CodeTokens, needsScript } from "../../../shared/article/code-block.ts";
import { textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { highlight } from "../../../shared/content/highlight.ts";
import { rememberSettings } from "../../../shared/theme-lab/remember-settings.ts";
import { DocsColors, Type } from "../../../shared/theme.ts";
import { OWN_PAGES } from "../own-pages.ts";
import { titled } from "../site.ts";
import { Controls } from "../theme-lab/controls.ts";
import { changesOf, codeForApp, codeForPart, queryOf, readSettings } from "../theme-lab/settings.ts";

/** A file of its own: every page has a link to this one, and fetches its code early. */
const Preview = lazyComposable(() => import("../theme-lab/preview.ts"), { placeholder: () => Skeleton({ height: 900 }) });

const PAGE = OWN_PAGES["/theme"];
export const meta = { title: titled(PAGE.title), description: PAGE.description };

const ThemePage = () => {
  const settings = rememberSettings(readSettings, queryOf);
  const { mode } = settings.value;
  PageColumn(PAGE, () => {
    Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "24px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" }).xl((m) => m.css({ "grid-template-columns": "300px minmax(0, 1fr)" }).padding({ right: 40 })) }, () => {
      Column({ modifier: needsScript.xl((m) => m.position("sticky", { top: "84px" })).css({ gap: "14px" }), horizontalAlignment: "stretch" }, () => {
        Controls(settings);
        Text("The address of this page holds your settings. Copy it to share them.", { as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.padding({ horizontal: 4 }) });
      });
      ComposeUiTheme({ ...changesOf(settings.value), ...(mode !== "device" && { mode }) }, () => {
        Element("div", {
          attrs: { role: "group", "aria-label": "Components in this theme" },
          modifier: Modifier.background(Colors.background).color(Colors.onSurface).borderRadius(Shapes.large).border(1, Colors.outline).padding(12).sm((m) => m.padding(20)).css({ "min-width": "0" }),
        }, Preview);
      });
    });
    Element("div", { modifier: Modifier.fillMaxWidth().padding({ top: 40 }).css({ display: "grid", gap: "20px", "grid-template-columns": "minmax(0, 1fr)" }).xl((m) => m.css({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" }).padding({ right: 40 })) }, () => {
      ThemeCode("For the whole app", codeForApp(settings.value));
      ThemeCode("For a part of a page", codeForPart(settings.value));
    });
    Element("p", { modifier: Modifier.padding({ top: 24 }).css({ "max-width": "35.5rem", "line-height": "1.6" }) }, () => {
      Text("One accent is enough. The text on it, its side, links, and chosen rows are worked out from it, and can be read with any color. ");
      SiteLink({ href: "/guide/changing", modifier: textLink }, () => Text("Everything else that can be changed"));
      Text(" is in the guide.");
    });
  });
};
export default ThemePage;

const ThemeCode = (title: string, code: string) => {
  CodeBlock({ title, code, language: "ts", colors: { container: DocsColors.code }, highlight: (text) => CodeTokens(highlight(text, "ts")) });
};
