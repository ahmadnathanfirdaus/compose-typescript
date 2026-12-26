import { BasicDisclosure, widgetCss, Modifier, Element, Icon, type Content, type WithModifier, type TextStyle } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { quiet } from "../look/relief.ts";
import { contentOn } from "../overlay/content-on.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { Text } from "../text/text.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { OVER } from "./chosen-key.ts";

/** `border` is the line below it, and `textStyle` is for the title. */
export interface AccordionLook extends Look<"container" | "content" | "border" | "icon", "header" | "title" | "arrow" | "content"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { accordion: AccordionLook }
}

export interface AccordionProps extends WithModifier, AccordionLook, Animated {
  title: string;
  /** The same as `textStyle`. */
  titleStyle?: TextStyle;
  /** Accordions in the same group open one at a time. BasicAccordion() around them does that too, and adds the arrow keys. */
  group?: string;
  initiallyOpen?: boolean;
}
const useChevronCss = widgetCss("chevron", [
  "details[open]:not([data-k-closing])>summary>[data-k-chevron]{rotate:180deg}",
  "@media (prefers-reduced-motion:no-preference){[data-k-chevron]{transition:rotate var(--ui-motion-medium) var(--ui-motion-standard)}}",
]);

/** Uses <details>, so it opens without JavaScript. */
export const Accordion = (props: AccordionProps, content: Content): void => {
  const p = { ...props, ...lookFor("accordion", props) };
  useChevronCss();
  const { colors = {}, parts = {}, contentPadding } = p;
  const { container, content: color = container && contentOn(container) } = colors;
  let look = Modifier.fillMaxWidth().css({ "border-bottom": `1px solid ${colors.border ?? Colors.outline}` });
  if (container) look = look.background(container);
  if (color) look = look.color(color);
  BasicDisclosure({
    animationSpec: motionOf(p, "medium"), group: p.group, initiallyExpanded: p.initiallyOpen, modifier: look.overrideWith(lookModifier({ shape: p.shape })).overrideWith(p.modifier),
    headerModifier: Modifier.css({ display: "flex", "justify-content": "space-between", "align-items": "center", gap: "16px" })
      .heightIn({ min: Sizes.row }).padding(contentPadding ?? Spacing.medium).margin({ vertical: 4 }).borderRadius(Shapes.small)
      .then(quiet(OVER)).focus((m) => m.css({ "outline-offset": "0px" })).overrideWith(parts.header),
    header: () => {
      Text(p.title, { style: { ...Typography.titleSmall, ...p.textStyle, ...p.titleStyle }, modifier: parts.title });
      Icon("M6 9l6 6 6-6", { size: 20, modifier: Modifier.color(colors.icon ?? color ?? Colors.muted).css({ "flex-shrink": "0" }).attr("data-k-chevron", "").overrideWith(parts.arrow) });
    },
  }, () => Element("div", { modifier: Modifier.padding(contentPadding ?? { horizontal: Spacing.medium, top: 4, bottom: 20 }).overrideWith(parts.content) }, content));
};
