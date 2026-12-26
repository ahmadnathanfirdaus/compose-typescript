import { DisposableEffect, Element, Link, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { OutlineItem } from "../content/blocks.ts";
import { MONO, Type } from "../theme.ts";
import { HEADER_HEIGHT } from "../layout/sizes.ts";

/** The last heading that has passed the top of the screen, with some room for one that is about to. */
const headingInView = (items: readonly OutlineItem[]): string | null => {
  let current: string | null = null;
  for (const { id } of items) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top === undefined || top > innerHeight * 0.3) break;
    current = id;
  }
  return current;
};

/** The headings of a page. Follows the reader where it stays in view. */
export const Outline = (items: readonly OutlineItem[], { isFolded = false } = {}) => {
  const current = remember(() => mutableStateOf<string | null>(null));
  DisposableEffect(items, () => {
    if (isFolded) return;
    let frame = 0;
    const update = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        current.value = headingInView(items);
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
    };
  });
  if (items.length < 2) return;

  const place = isFolded ? Modifier : Modifier.position("sticky", { top: `${HEADER_HEIGHT + 48}px` }).css({ "max-height": `calc(100dvh - ${HEADER_HEIGHT + 72}px)`, "overflow-y": "auto" }).margin({ top: 48 });
  Element("nav", { modifier: place.semantics("On this page") }, () => {
    if (!isFolded) Text("On this page", { as: "p", style: Type.small, fontWeight: 600, modifier: Modifier.padding({ bottom: 8 }) });
    Element("ul", {}, () => {
      for (const item of items) key(item.id, () => Element("li", {}, () => {
        const isCurrent = current.value === item.id;
        Link({
          href: `#${item.id}`,
          modifier: Modifier.color(isCurrent ? Colors.primaryText : Colors.muted).padding({ vertical: isFolded ? 10 : 4, left: item.level === 3 ? 14 : 0 })
            .css({ display: "block", "text-decoration": "none", "overflow-wrap": "anywhere", ...(item.isCode && { "font-family": MONO }) })
            .attrs({ "aria-current": isCurrent ? "location" : undefined }).hover((m) => m.color(Colors.primaryText)),
        }, () => Text(item.text, { fontSize: item.isCode ? "0.75rem" : Type.small.fontSize, lineHeight: 1.4 }));
      }));
    });
  });
};
