import { Element, Modifier, lazyComposable } from "compose-typescript";
import { Colors, MaterialTheme, Shape, Skeleton } from "compose-typescript/material";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { CodeBlock, needsScript } from "../../../shared/article/code-block.ts";
import { textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { highlight } from "../../../shared/content/highlight.ts";
import { Text } from "../../../shared/text.ts";
import { rememberSettings } from "../../../shared/theme-lab/remember-settings.ts";
import { DocsColors, Type } from "../../../shared/theme.ts";
import { OWN_PAGES } from "../own-pages.ts";
import { titled } from "../site.ts";
import { Controls } from "../theme-lab/controls.ts";
import { changesOf, codeForApp, codeForPart, queryOf, readSettings } from "../theme-lab/settings.ts";

/** A file of its own: every page has a link to this one, and fetches its code early. */
const Preview = lazyComposable(() => import("../theme-lab/preview.ts"), { placeholder: () => Skeleton({ variant: "rectangular", modifier: Modifier.height(900) }) });

const PAGE = OWN_PAGES["/theme"];
export const meta = { title: titled(PAGE.title), description: PAGE.description };

const oneColumn = Modifier.fillMaxWidth().css({ display: "grid", gap: "24px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" });

const ThemePage = () => {
  const settings = rememberSettings(readSettings, queryOf);
  const { mode } = settings.value;
  PageColumn(PAGE, () => {
    Element("div", { modifier: oneColumn.lg((m) => m.css({ "grid-template-columns": "300px minmax(0, 1fr)" })) }, () => {
      Element("div", { modifier: needsScript.lg((m) => m.position("sticky", { top: 88 })).css({ display: "grid", gap: "12px", "grid-template-columns": "minmax(0, 1fr)" }) }, () => {
        Controls(settings);
        Text("The address of this page holds your settings. Copy it to share them.", { as: "p", style: Type.small, color: DocsColors.quiet });
      });
      MaterialTheme({ ...changesOf(settings.value), ...(mode !== "device" && { mode }) }, () => {
        Element("div", {
          attrs: { role: "group", "aria-label": "Components in this theme" },
          modifier: Modifier.background(Colors.backgroundDefault).color(Colors.textPrimary).borderRadius(Shape.borderRadius).border(1, Colors.divider).padding(12).sm((m) => m.padding(20)).css({ "min-width": "0" }),
        }, Preview);
      });
    });
    Element("div", { modifier: oneColumn.padding({ top: 40 }).lg((m) => m.css({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" })) }, () => {
      CodeBlock({ title: "For the whole app", language: "ts", tokens: highlight(codeForApp(settings.value), "ts") });
      CodeBlock({ title: "For a part of a page", language: "ts", tokens: highlight(codeForPart(settings.value), "ts") });
    });
    Element("p", { modifier: Modifier.padding({ top: 24 }).css({ "max-width": "35.5rem", "line-height": "1.6" }) }, () => {
      Text("One value for a color is enough. Its lighter and darker tone, and the text on it, are worked out from it, and can be read with any color. ");
      SiteLink({ href: "/guide/theme", modifier: textLink }, () => Text("Everything else that a theme can change"));
      Text(" is in the guide.");
    });
  });
};
export default ThemePage;
