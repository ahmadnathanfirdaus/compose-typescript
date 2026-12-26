import { Element, Link, Modifier, key, rememberIsCurrentPath, widgetCss } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { PageLink } from "../../shared/navigation.ts";
import { Type } from "../../shared/theme.ts";
import { SECTIONS } from "../navigation.ts";

/**
 * Drawn as a tree of calls, like the compositions that these pages are about: a line down from every section, and a
 * short branch to every page.
 */
const useTreeCss = widgetCss("page-tree", [
  `[data-tree] li{position:relative;padding-inline-start:18px}`,
  `[data-tree] li::before{content:"";position:absolute;inset-inline-start:3px;top:0;bottom:0;border-inline-start:1px solid var(--ui-colors-outline)}`,
  `[data-tree] li:last-child::before{bottom:50%}`,
  `[data-tree] li::after{content:"";position:absolute;inset-inline-start:3px;top:50%;width:9px;border-top:1px solid var(--ui-colors-outline)}`,
  `[data-tree] li:has(>[aria-current=page])::after{border-top:2px solid var(--ui-colors-primary);width:12px;margin-top:-1px}`,
]);

/** Links to every page. `isRoomy` makes them high enough for a finger. */
export const PageTree = ({ isRoomy = false } = {}) => {
  useTreeCss();
  for (const section of SECTIONS) key(section.title, () => {
    Element("div", { modifier: Modifier.padding({ bottom: 20 }).attr("data-tree", "") }, () => {
      Text(section.title, { as: "p", style: Type.small, fontWeight: 600, modifier: Modifier.padding({ bottom: 4 }) });
      Element("ul", {}, () => {
        for (const page of section.pages) key(page.path, () => Element("li", {}, () => Leaf(page, isRoomy)));
      });
    });
  });
};

const Leaf = (page: PageLink, isRoomy: boolean) => {
  const isCurrent = rememberIsCurrentPath(page.path, true);
  Link({
    href: page.path,
    modifier: Modifier.color(isCurrent ? Colors.primary : Colors.onSurface)
      .css({ display: "flex", "align-items": "center", "text-decoration": "none", "min-height": isRoomy ? "44px" : "30px" })
      .hover((m) => m.color(Colors.primary)),
  }, () => Text(page.label, { style: Type.ui, fontSize: isRoomy ? "1rem" : "0.875rem", fontWeight: isCurrent ? 600 : 400 }));
};
