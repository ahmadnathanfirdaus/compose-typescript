import { Element, Modifier, type Content, type ModifierChain, type WithModifier, type WithTag } from "../../framework.ts";
import { actionsRow } from "../layout/actions-row.ts";
import { slot, slotLook, type ActionsDefaults, type SlotDefaults } from "../layout/slot.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors, createTransition, spacing } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";

export interface AccordionSummaryDefaults extends Look<"container" | "content" | "border" | "icon", "content" | "expandIconWrapper"> {
  /** An arrow that points down. It turns when it opens. A theme can say it for all of them. */
  expandIcon?: Content;
}
export interface AccordionDetailsDefaults extends SlotDefaults {}
export interface AccordionActionsDefaults extends ActionsDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { accordionSummary: AccordionSummaryDefaults; accordionDetails: AccordionDetailsDefaults; accordionActions: AccordionActionsDefaults }
}
export interface AccordionSummaryProps extends WithModifier, AccordionSummaryDefaults {}
export interface AccordionDetailsProps extends WithTag, AccordionDetailsDefaults {}
export interface AccordionActionsProps extends WithTag, AccordionActionsDefaults {}

const shortest = (property: string | string[]): string => createTransition(property, { duration: "shortest" });
const HEAD: ModifierChain = Modifier.css({ display: "flex", "align-items": "center", width: "100%", "min-height": "var(--m-acc-height,48px)", "background-color": "var(--m-acc-focus,transparent)", opacity: "var(--m-acc-seen,1)" })
  .padding({ vertical: 0, horizontal: spacing(2) }).transition(shortest(["min-height", "background-color"]));

interface SummaryWidget {
  (text: string, props?: AccordionSummaryProps): void;
  (props: AccordionSummaryProps, content: Content): void;
  (content: Content): void;
}
/**
 * The part of an Accordion that is always there, for its option `summary`. For a heading that people can jump to with a screen reader:
 * `AccordionSummary(() => Typography("Shipping", { as: "h3" }))`.
 */
export const AccordionSummary: SummaryWidget = (a: string | AccordionSummaryProps | Content, b?: AccordionSummaryProps | Content): void => {
  const isText = typeof a === "string";
  const props = (isText ? b ?? {} : typeof a === "function" ? {} : a) as AccordionSummaryProps;
  const content = (typeof a === "function" ? a : b) as Content;
  const p = { ...props, ...lookFor("accordionSummary", props) };
  const { expandIcon, colors = {}, parts = {} } = p;
  const words = Modifier.css({ display: "flex", "flex-grow": "1", "min-width": "0", "text-align": "start" }).margin({ vertical: "var(--m-acc-room,12px)" }).transition(shortest("margin")).overrideWith(parts.content);
  Element("span", { modifier: slotLook(HEAD, p).overrideWith(p.modifier) }, () => {
    if (isText) Element("span", { modifier: words, text: a });
    else Element("span", { modifier: words }, () => InheritText(content));
    if (!expandIcon) return;
    const arrow = Modifier.css({ display: "flex", "flex-shrink": "0", rotate: "var(--m-acc-turn,0deg)" }).color(colors.icon ?? Colors.actionActive).transition(shortest("rotate"));
    Element("span", { modifier: arrow.overrideWith(parts.expandIconWrapper) }, expandIcon);
  });
};

/** What opens. */
export const AccordionDetails = slot<AccordionDetailsDefaults>("accordionDetails", () => Modifier.padding({ top: spacing(1), horizontal: spacing(2), bottom: spacing(2) }));
/** The buttons at the end of what opens. */
export const AccordionActions = slot<AccordionActionsDefaults>("accordionActions", (p) => actionsRow(p, true));
