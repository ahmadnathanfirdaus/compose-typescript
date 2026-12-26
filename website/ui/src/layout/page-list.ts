import { Element, Link, Modifier, key, rememberIsCurrentPath } from "compose-typescript";
import { Text, trayKey } from "compose-typescript/ui";
import type { PageLink } from "../../../shared/navigation.ts";
import { Type } from "../../../shared/theme.ts";
import { SECTIONS } from "../navigation.ts";

/** Links to every page. The open one is a key that stands out, as in every navigation of Compose UI. */
export const PageList = ({ isRoomy = false } = {}) => {
  for (const section of SECTIONS) key(section.title, () => {
    Element("div", { modifier: Modifier.padding({ bottom: 22 }) }, () => {
      Text(section.title, { as: "p", style: Type.small, fontWeight: 700, modifier: Modifier.padding({ horizontal: 10, bottom: 4 }) });
      Element("ul", { modifier: Modifier.css({ display: "grid", gap: "2px" }) }, () => {
        for (const page of section.pages) key(page.path, () => Element("li", {}, () => Item(page, isRoomy)));
      });
    });
  });
};

const Item = (page: PageLink, isRoomy: boolean) => {
  const isCurrent = rememberIsCurrentPath(page.path, true);
  Link({
    href: page.path,
    modifier: trayKey({ selected: isCurrent }).css({ display: "flex", "align-items": "center", "text-decoration": "none" }).heightIn({ min: isRoomy ? 44 : 32 }).padding({ horizontal: 10, vertical: 3 }),
  }, () => Text(page.label, { style: Type.ui, fontSize: isRoomy ? "1rem" : "0.875rem", fontWeight: isCurrent ? 650 : 450 }));
};
