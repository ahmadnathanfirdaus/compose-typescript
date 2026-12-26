import { DisposableEffect, Element, Modifier, key } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { MovedComponent } from "../content/blocks.ts";
import { addressOf } from "../links.ts";
import { MONO, Type } from "../theme.ts";
import { InlineText, textLink } from "./inline.ts";
import { SiteLink } from "./site-link.ts";

/** Components that have their page on the other site. Every name keeps its anchor, so an old link to it goes on to the new page. */
export const Moved = (components: readonly MovedComponent[]) => {
  DisposableEffect(components, () => {
    const target = components.find((component) => component.name === decodeURIComponent(location.hash.slice(1)));
    if (target) location.replace(addressOf(target.href));
  });
  Element("ul", { modifier: Modifier.fillMaxWidth().css({ "border-top": `1px solid ${Colors.outline}` }) }, () => {
    for (const { name, href, doc } of components) key(name, () => {
      Element("li", { attrs: { id: name }, modifier: Modifier.css({ "border-bottom": `1px solid ${Colors.outline}`, display: "grid", gap: "0 20px" }).padding({ vertical: 9 }).md((m) => m.css({ "grid-template-columns": "17rem minmax(0, 1fr)" })) }, () => {
        SiteLink({ href, modifier: textLink.css({ "overflow-wrap": "anywhere", "justify-self": "start" }) }, () => Text(name, { fontFamily: MONO, fontSize: "0.875rem" }));
        if (doc.length) Element("span", { modifier: Modifier.css({ "font-size": Type.ui.fontSize, "line-height": "1.5" }).color(Colors.muted) }, () => InlineText(doc));
      });
    });
  });
};
