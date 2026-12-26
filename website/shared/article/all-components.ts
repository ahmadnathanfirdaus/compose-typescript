import { Element, Link, Modifier, key } from "compose-typescript";
import { Text } from "../text.ts";
import type { Library } from "../content/create-library.ts";
import { summaryOf } from "../content/reference.ts";
import type { NavigationSection } from "../navigation.ts";
import { DocsColors, MONO, Type, Width } from "../theme.ts";
import { PageColumn } from "./article-page.ts";
import { textLink } from "./inline.ts";
import { SiteLink } from "./site-link.ts";

export interface ComponentGroup {
  path: string;
  label: string;
  components: { name: string; summary: string }[];
}

/** For load(): the components of every page, in the order of the navigation. Guides that have one or two come last. */
export const groupsOf = ({ componentPages, sources }: Library, sections: NavigationSection[]): ComponentGroup[] => {
  const pages = componentPages();
  const inOrder = sections.flatMap((section) => section.pages).toSorted((a, b) => Number(!a.path.startsWith("/components/")) - Number(!b.path.startsWith("/components/")));
  return inOrder.flatMap(({ path, label }) => {
    const page = pages.find((each) => each.path === path);
    return page ? [{ path, label, components: page.names.map((name) => ({ name, summary: summaryOf(sources.api.find((entry) => entry.name === name)!) })) }] : [];
  });
};

export const AllComponents = (p: { title: string; description: string; others: { href: string; label: string }[] }, groups: readonly ComponentGroup[]) => {
  PageColumn(p, () => {
    Element("p", { modifier: Modifier.padding({ bottom: 40 }).css({ display: "flex", "flex-wrap": "wrap", gap: "4px 24px" }) }, () => {
      for (const { href, label } of p.others) key(href, () => SiteLink({ href, modifier: textLink }, () => Text(label, { style: Type.ui })));
    });
    for (const group of groups) key(group.path, () => {
      Element("section", { modifier: Modifier.fillMaxWidth().widthIn({ max: Width.figure }).padding({ bottom: 40 }) }, () => {
        Element("h2", { modifier: Modifier.css({ "font-size": Type.part.fontSize, "font-weight": Type.part.fontWeight, "font-family": Type.part.fontFamily }).padding({ bottom: 8 }) }, () => {
          Link({ href: group.path, modifier: textLink.then(Modifier.css({ display: "inline-block" }).padding({ vertical: 2 })) }, () => Text(group.label));
        });
        Element("ul", {}, () => {
          for (const { name, summary } of group.components) key(name, () => {
            Element("li", { modifier: Modifier.css({ "border-top": `1px solid ${DocsColors.line}`, display: "grid", gap: "0 20px" }).padding({ vertical: 8 }).md((m) => m.css({ "grid-template-columns": "17rem minmax(0, 1fr)" })) }, () => {
              Link({ href: `${group.path}#${name}`, modifier: Modifier.css({ "text-decoration": "none", "overflow-wrap": "anywhere" }).hover((m) => m.css({ "text-decoration": "underline" })) }, () => Text(name, { fontFamily: MONO, fontSize: "0.875rem" }));
              if (summary) Text(summary, { style: Type.ui, color: DocsColors.quiet });
            });
          });
        });
      });
    });
  });
};
