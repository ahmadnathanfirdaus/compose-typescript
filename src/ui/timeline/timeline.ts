import { Element, key, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes, Typography } from "../theme/theme.ts";

/** `mark` is the dot, or what is behind an icon, with `icon` on it. `label` is the color of the times. */
export interface TimelineLook extends Look<"content" | "label" | "mark" | "icon" | "line", "item" | "mark" | "line" | "title" | "time"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { timeline: TimelineLook }
}

export interface TimelineItem {
  /** Unique in the list. Its place by default. */
  id?: string;
  title: string;
  /** When it was, as people read it: "2 May, 14:10". */
  time?: string;
  /** The same for machines: "2026-05-02T14:10". */
  dateTime?: string;
  /** Instead of the dot. */
  icon?: Content;
  /** The color of its mark, e.g. Colors.error for something that failed. The words have to say it too. */
  color?: string;
  /** Below the title: a text, a picture, a button. */
  content?: Content;
}
export interface TimelineProps extends WithModifier, TimelineLook {
  /** What it is about, for screen readers, e.g. "Delivery". */
  label: string;
  /** In the order of the page. */
  items: readonly TimelineItem[];
}

const MARK = "1.75rem";
/** What happened, one after the other: a delivery, changes of a document. For steps that people still have to take, use a Stepper. */
export const Timeline = (props: TimelineProps): void => {
  const p = { ...props, ...lookFor("timeline", props) };
  const { items, colors = {}, parts = {} } = p;
  let list = Modifier.fillMaxWidth().margin(0).padding(0).css({ "list-style": "none" }).css(textCss({ style: Typography.bodySmall }));
  if (colors.content) list = list.color(colors.content);
  Element("ol", { modifier: list.attrs({ role: "list", "aria-label": p.label }).overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(p.modifier) }, () => {
    items.forEach((item, i) => key(item.id ?? i, () => {
      const isLast = i === items.length - 1;
      const color = item.color ?? colors.mark;
      Element("li", { modifier: Modifier.css({ display: "grid", "grid-template-columns": `${MARK} minmax(0, 1fr)`, "column-gap": "12px" }).overrideWith(parts.item) }, () => {
        Element("span", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", "align-items": "center" }), attrs: { "aria-hidden": "true" } }, () => {
          const mark = item.icon
            ? Modifier.size(MARK).borderRadius(p.shape ?? Shapes.small).background(colors.mark ?? Colors.surfaceVariant).color(colors.icon ?? item.color ?? Colors.onSurface)
            : Modifier.size(12).margin({ vertical: `calc((${MARK} - 12px) / 2)` }).borderRadius(p.shape ?? "4px").background(color ?? Colors.muted);
          Element("span", { modifier: Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0", outline: "1px solid transparent", "outline-offset": "-1px" }).then(mark).overrideWith(parts.mark) }, item.icon);
          if (!isLast) Element("span", { modifier: Modifier.width(2).css({ flex: "1 1 auto", "min-height": "12px", "border-inline-start": `2px solid ${colors.line ?? Colors.outline}`, "margin-block": item.icon ? "4px" : "-2px" }).overrideWith(parts.line) });
        });
        Element("div", { modifier: Modifier.css({ "min-width": "0", "overflow-wrap": "break-word" }).padding({ top: 3, bottom: isLast ? 0 : 20 }) }, () => {
          Element("div", { modifier: Modifier.css({ display: "flex", "flex-wrap": "wrap", "align-items": "baseline", "column-gap": "10px" }) }, () => {
            Element("span", { modifier: Modifier.css(textCss({ style: Typography.label })).css({ "line-height": "1.5" }).overrideWith(parts.title), text: item.title });
            if (item.time) {
              Element("time", {
                modifier: Modifier.css({ "font-size": Typography.labelSmall.fontSize, "font-variant-numeric": "tabular-nums" }).color(colors.label ?? Colors.muted).overrideWith(parts.time),
                attrs: { datetime: item.dateTime }, text: item.time,
              });
            }
          });
          if (item.content) Element("div", { modifier: Modifier.padding({ top: 4 }) }, item.content);
        });
      });
    }));
  });
};
