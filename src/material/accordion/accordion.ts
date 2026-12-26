import { BasicAccordion, BasicDisclosure, Modifier, px, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { paperModifier, type PaperDefaults } from "../paper/paper.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { durationForHeight, motionFor } from "../transitions/theme-motion.ts";
import { AccordionSummary } from "./accordion-parts.ts";
import { ACCORDION, cornersOf, useAccordionCss } from "./accordion-css.ts";

export interface AccordionDefaults extends PaperDefaults {
  /** An open one stays next to the others and does not get a higher head. */
  disableGutters?: boolean;
  /** How long it takes to open, in ms. "auto" depends on the height. Default: "auto" */
  timeout?: number | "auto";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { accordion: AccordionDefaults }
}
export interface AccordionProps extends WithModifier, AccordionDefaults {
  /** What is always there: a text, or an AccordionSummary, which can have an arrow. */
  summary: string | Content;
  /** Leave it out, and it keeps that itself. */
  expanded?: boolean;
  /** Also when the browser opens it, to show something that was searched for on the page. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Open at first, when it keeps that itself. */
  initiallyExpanded?: boolean;
  /** false keeps it as it is. Default: true */
  enabled?: boolean;
  /** Those with the same name open one at a time. AccordionGroup does that for all inside. */
  group?: string;
}

/**
 * Something that opens below its name:
 *
 *   Accordion({ summary: () => AccordionSummary({ expandIcon: ArrowIcon }, () => Typography("Shipping")) }, () => {
 *     AccordionDetails(() => Typography("Two to four days."));
 *   });
 *
 * It is a `<details>`, so it works before any script is there, and searching on the page finds what is in it. Several of them below each
 * other look like one sheet, and an open one moves away from the others.
 */
export const Accordion = (props: AccordionProps, content: Content): void => {
  const p = { ...props, ...lookFor("accordion", props) };
  const { summary, enabled = true, disableGutters, square, timeout = "auto", colors = {} } = p;
  useAccordionCss();
  let m = paperModifier({ ...p, square: true }).css({ position: "relative", "overflow-anchor": "none" }).transition(createTransition("margin", { duration: "shortest" })).attr(ACCORDION, disableGutters ? "tight" : "");
  if (!square) m = m.css({ "border-radius": cornersOf(p.shape === undefined ? undefined : px(p.shape)) });
  if (!disableGutters) m = m.expanded((at) => at.css({ "margin-top": "var(--m-acc-above,16px)", "margin-bottom": "var(--m-acc-below,16px)" }));
  if (!enabled) m = m.css({ "background-color": Colors.actionDisabledBackground });
  if (colors.border) m = m.css({ "--m-acc-line": colors.border });
  BasicDisclosure({
    header: () => (typeof summary === "string" ? AccordionSummary(summary) : summary()),
    headerModifier: Modifier.css({ display: "block", "border-radius": "inherit", "user-select": "none", "-webkit-user-select": "none" }).focus((at) => at.css({ "--m-acc-focus": Colors.actionFocus, "outline-offset": "-2px" }))
      .disabled((at) => at.css({ cursor: "default", "--m-acc-seen": "0.38" })),
    expanded: p.expanded, onExpandedChange: p.onExpandedChange, initiallyExpanded: p.initiallyExpanded, group: p.group, enabled,
    animationSpec: (element) => motionFor({ timeout: timeout === "auto" ? durationForHeight(element.clientHeight) : timeout }, "enter", "standard")(element),
    modifier: m.overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(p.modifier),
  }, content);
};

export interface AccordionGroupProps extends WithModifier {
  /** Lets several be open at the same time. */
  allowMultiple?: boolean;
}
/** Accordions that belong together: opening one closes the others, and the arrow keys move between them. */
export const AccordionGroup = (p: AccordionGroupProps, content: Content): void => BasicAccordion(p, content);
