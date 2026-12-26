import { CompositionLocalProvider, compositionLocalOf, Element, Modifier, widgetCss, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { slotLook, type SlotDefaults } from "../layout/slot.ts";
import { lookFor } from "../look/customize.ts";

/** On which side of the line the content is. "alternate" changes with every item, and "alternate-reverse" begins on the other side. "start" and "end" follow the reading direction. */
export type TimelinePosition = "start" | "end" | "alternate" | "alternate-reverse";
export interface TimelineDefaults extends SlotDefaults {
  /** Default: "end" */
  position?: TimelinePosition;
}
export interface TimelineItemDefaults extends SlotDefaults {
  /** Default: that of the Timeline */
  position?: TimelinePosition;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { timeline: TimelineDefaults; timelineItem: TimelineItemDefaults }
}
export interface TimelineProps extends WithTag, TimelineDefaults {
  /** What it is about, for screen readers. */
  contentDescription?: string;
}
export interface TimelineItemProps extends WithTag, TimelineItemDefaults {}

const LocalPosition = compositionLocalOf<TimelinePosition>(() => "end");
const ITEM = "data-m-timeline";
const turned = (selector: string): string => `${selector}{--m-tl-row:row-reverse;--m-tl-content:end;--m-tl-opposite:start}`;
/** An item can turn around by its place in the list, so its parts read variables. */
const useTimelineCss = widgetCss("material-timeline", [
  `[${ITEM}]{--m-tl-row:row;--m-tl-content:start;--m-tl-opposite:end}`,
  turned(`[${ITEM}=start],[${ITEM}=alternate]:nth-of-type(even),[${ITEM}=alternate-reverse]:nth-of-type(odd)`),
  // The line stays in the middle where nothing is on its other side.
  `[${ITEM}]:not(:has([data-m-opposite]))::before{content:"";flex:1;padding:6px 16px}`,
]);

/**
 * What happened, one after the other:
 *
 *   Timeline(() => {
 *     TimelineItem(() => {
 *       TimelineOppositeContent("09:30", { color: "textSecondary" });
 *       TimelineSeparator(() => { TimelineDot(); TimelineConnector(); });
 *       TimelineContent("Order sent");
 *     });
 *   });
 */
export const Timeline: ContainerWidget<TimelineProps> = (a: TimelineProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("timeline", props) };
  const m = Modifier.margin(0).css({ display: "flex", "flex-direction": "column", "flex-grow": "1", "list-style": "none" }).padding({ horizontal: 16, vertical: 6 }).attrs({ role: "list", "aria-label": p.contentDescription });
  Element(p.as ?? "ol", { modifier: slotLook(m, p).overrideWith(p.modifier) }, () => CompositionLocalProvider([LocalPosition.provides(p.position ?? "end")], content!));
};

/** One moment of a Timeline: a TimelineSeparator with a TimelineContent, and a TimelineOppositeContent before it if there is something for the other side. */
export const TimelineItem: ContainerWidget<TimelineItemProps> = (a: TimelineItemProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("timelineItem", props) };
  useTimelineCss();
  const m = Modifier.css({ display: "flex", "flex-direction": "var(--m-tl-row)", position: "relative", "list-style": "none" }).heightIn({ min: 70 }).attr(ITEM, p.position ?? LocalPosition.current);
  Element(p.as ?? "li", { modifier: slotLook(m, p).overrideWith(p.modifier) }, content);
};
