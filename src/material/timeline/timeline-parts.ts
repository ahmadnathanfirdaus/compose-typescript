import { Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, Shadows } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { Typography, type TypographyDefaults, type TypographyProps } from "../typography/typography.ts";

export interface TimelineDotDefaults extends Look<"container" | "content" | "border"> {
  /** Default: "filled" */
  variant?: "filled" | "outlined";
  /** Default: "grey" */
  color?: "grey" | "inherit" | ColorName;
}
export interface TimelineConnectorDefaults extends Pick<Look<"container">, "colors" | "shape"> {}
export interface TimelineTextDefaults extends TypographyDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { timelineDot: TimelineDotDefaults; timelineConnector: TimelineConnectorDefaults; timelineContent: TimelineTextDefaults; timelineOppositeContent: TimelineTextDefaults }
}
export interface TimelineDotProps extends WithModifier, TimelineDotDefaults {}
export interface TimelineConnectorProps extends WithModifier, TimelineConnectorDefaults {}
export interface TimelineContentProps extends TypographyProps {}

/** The dot, and the line to the next one. */
export const TimelineSeparator = (content: Content, { modifier }: WithModifier = {}): void =>
  Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", flex: "0", "align-items": "center" }).overrideWith(modifier) }, content);

const dotLook = (p: TimelineDotDefaults): ModifierChain => {
  const { variant = "filled", color = "grey", colors = {} } = p;
  const role = color === "grey" || color === "inherit" ? undefined : colorRole(color);
  let m = Modifier.css({ display: "flex", "align-self": "baseline" }).margin({ vertical: "11.5px" }).padding(4).borderRadius("50%");
  if (variant === "outlined") {
    const line = colors.border ?? role?.text ?? (color === "grey" ? Colors.grey400 : "currentColor");
    m = m.border(2, line).css({ "background-color": colors.container ?? "transparent" });
    if (colors.content) m = m.color(colors.content);
    return m.overrideWith(lookModifier(p));
  }
  const container = colors.container ?? role?.main ?? (color === "grey" ? Colors.grey400 : undefined);
  const content = colors.content ?? (colors.container ? contrastTextOn(colors.container) : role?.contrastText ?? (color === "grey" ? Colors.grey50 : undefined));
  m = m.border(2, colors.border ?? "transparent").shadow(Shadows[1]).then(forcedEdge());
  if (container) m = m.css({ "background-color": container });
  return (content ? m.color(content) : m).overrideWith(lookModifier(p));
};
/** A moment on the line, with or without an icon in it. Its color is decoration: say in words what it means. */
export const TimelineDot = (props: TimelineDotProps = {}, content?: Content): void => {
  const p = { ...props, ...lookFor("timelineDot", props) };
  Element("span", { modifier: dotLook(p).overrideWith(p.modifier) }, content);
};

/** The line from one moment to the next. */
export const TimelineConnector = (props: TimelineConnectorProps = {}): void => {
  const p = { ...props, ...lookFor("timelineConnector", props) };
  Element("span", { modifier: Modifier.width(2).css({ "flex-grow": "1", "background-color": p.colors?.container ?? Colors.grey400 }).then(forcedEdge()).overrideWith(lookModifier(p)).overrideWith(p.modifier) });
};

const textAt = (name: "timelineContent" | "timelineOppositeContent", place: ModifierChain) => (text: string | Content, props: TimelineContentProps = {}): void => {
  const { shape, contentPadding = { horizontal: 16, vertical: 6 }, modifier, ...p } = { ...props, ...lookFor(name, props) };
  const look: TypographyProps = { variant: "body1", as: "div", ...p, modifier: place.css({ flex: "1" }).overrideWith(lookModifier({ shape, contentPadding })).overrideWith(modifier) };
  if (typeof text === "string") Typography(text, look);
  else Typography(look, text);
};
/** What happened: `TimelineContent("Order sent")`. */
export const TimelineContent = textAt("timelineContent", Modifier.css({ "text-align": "var(--m-tl-content)" }));
/** What is on the other side of the line, usually when it was. It comes before the TimelineSeparator. */
export const TimelineOppositeContent = textAt("timelineOppositeContent", Modifier.css({ "text-align": "var(--m-tl-opposite)", "margin-inline-end": "auto" }).attr("data-m-opposite", ""));
