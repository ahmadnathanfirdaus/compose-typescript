import { Modifier, key, rememberIsCurrentPath } from "compose-typescript";
import { List, ListItemButton, ListItemText, ListSubheader } from "compose-typescript/material";
import type { PageLink } from "../../../shared/navigation.ts";
import { SECTIONS } from "../navigation.ts";

/** Links to every page. `isRoomy` makes them high enough for a finger. */
export const PageList = ({ isRoomy = false } = {}) => {
  for (const section of SECTIONS) key(section.title, () => {
    List({ as: "div", dense: !isRoomy, contentDescription: section.title, modifier: Modifier.css({ "break-inside": "avoid" }) }, () => {
      ListSubheader(section.title, { disableSticky: true, modifier: Modifier.css({ "line-height": "36px" }) });
      for (const page of section.pages) key(page.path, () => PageItem(page, isRoomy));
    });
  });
};

const PageItem = (page: PageLink, isRoomy: boolean) => {
  const isCurrent = rememberIsCurrentPath(page.path, true);
  ListItemButton({ href: page.path, selected: isCurrent, contentPadding: { horizontal: 16, vertical: isRoomy ? 6 : 1 } }, () => {
    ListItemText(page.label, { parts: { primary: isCurrent ? Modifier.css({ "font-weight": "500" }) : undefined } });
  });
};
