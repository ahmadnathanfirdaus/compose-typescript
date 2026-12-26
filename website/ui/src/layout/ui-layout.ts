import { Column, Element, Link, Modifier, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { version } from "../../../../package.json";
import { textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { SiteLayout } from "../../../shared/compose-ui/site-layout.ts";
import { Type, Width } from "../../../shared/theme.ts";
import { SITE } from "../site.ts";
import { PageList } from "./page-list.ts";

const LINKS = [
  { href: "/guide/getting-started", label: "Guide", section: "/guide" },
  { href: "/components", label: "Components", section: "/components" },
  { href: "/theme", label: "Try a theme", section: "/theme" },
  { href: "framework:/", label: "Framework" },
];

export const UiLayout = (page: Content) => SiteLayout({ site: SITE, wordmark: Wordmark, links: LINKS, PageTree: PageList, footer: Footer, searchHint: "Type a word, such as Button, date, or corners." }, page);

/** The mark is a key: its face and its side. */
const Wordmark = () => {
  Link({ href: "/", modifier: Modifier.color(Colors.onSurface).css({ display: "flex", "align-items": "center", gap: "10px", "text-decoration": "none", "white-space": "nowrap", "min-height": "44px" }) }, () => {
    Element("span", {
      attrs: { "aria-hidden": "true" },
      modifier: Modifier.width(22).height(17).borderRadius(5).background(Colors.primary).shadow(`0 4px 0 ${Colors.primaryEdge}`).margin({ bottom: 4 }).css({ "flex-shrink": "0" }),
    });
    Text("Compose UI", { fontSize: "1.0625rem", fontWeight: 750, letterSpacing: "-0.015em" });
  });
};

const Footer = () => {
  Column({ modifier: Modifier.widthIn({ max: Width.measure }).color(Colors.muted).css({ gap: "8px" }) }, () => {
    Element("p", { modifier: Modifier.css({ "font-size": Type.small.fontSize, "line-height": "1.5" }) }, () => {
      Text(`Compose UI ${version}, the design system of `);
      SiteLink({ href: "framework:/", modifier: textLink }, () => Text("compose-typescript"));
      Text(". These pages are made with it. The other one is ");
      SiteLink({ href: "material:/", modifier: textLink }, () => Text("Compose Material"));
      Text(".");
    });
    Text("It is not affiliated with Google or with Jetpack Compose.", { as: "p", style: Type.small });
  });
};
