import { BasicSpeedDialAction, Element, Modifier, touchTarget, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition, denseHeight, Shadows, Shape } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, withBlack, withWhite } from "../theme/tones.ts";
import { Tooltip, type TooltipPlacement } from "../tooltip/tooltip.ts";
import { variantModifier } from "../typography/typography.ts";
import { LocalSpeedDial } from "./speed-dial-icon.ts";

/** `label` is the text next to the button, with `showLabel`. */
export interface SpeedDialActionDefaults extends Look<"container" | "content" | "border" | "label", "label"> {
  /** The label is always there, and not only in a tooltip, which people on phones do not find. */
  showLabel?: boolean;
  /** Where the label is. Default: "start", or "top" for a dial that opens to the side */
  labelPlacement?: "start" | "end" | "top" | "bottom";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { speedDialAction: SpeedDialActionDefaults }
}
export interface SpeedDialActionProps extends WithModifier, SpeedDialActionDefaults {
  /** What it does. */
  label: string;
  /** What is on the button. */
  icon: Content;
  /** Does it. The dial closes by itself. */
  onClick: () => void;
  /** false for one that cannot be used now. */
  enabled?: boolean;
}

const DELAY = "var(--m-dial-delay,0s)";
const lookOf = (p: SpeedDialActionDefaults, open: boolean): ModifierChain => {
  const { container = Colors.backgroundPaper, content = p.colors?.container ? contrastTextOn(p.colors.container) : Colors.textSecondary, border } = p.colors ?? {};
  const over = p.colors?.container ? darkToneOf(container) : lightDark(withBlack(Colors.backgroundPaper, 15), withWhite(Colors.backgroundPaper, 15));
  const moves = createTransition(["scale", "opacity"], { duration: "shorter", delay: DELAY });
  const size = denseHeight(40);
  let m = forcedEdge().css({
    display: "inline-flex", "align-items": "center", "justify-content": "center", position: "relative", "flex-shrink": "0", width: size, height: size, margin: "8px", "border-radius": "50%", cursor: "pointer",
    "background-color": container, scale: open ? "1" : "0", opacity: open ? "1" : "0",
  }).color(content).shadow(Shadows[6]).transition(`${moves}, ${createTransition(["background-color", "box-shadow"], { duration: "short" })}`)
    .hover((at) => at.css({ "background-color": over })).active((at) => at.shadow(Shadows[12]))
    .disabled((at) => at.color(Colors.actionDisabled).css({ cursor: "default" }));
  if (border) m = m.border(1, border);
  return m.then(ripple({ centered: true })).then(touchTarget()).overrideWith(lookModifier(p));
};

const SIDES = { start: { "inset-inline-end": "100%", "margin-inline-end": "8px" }, end: { "inset-inline-start": "100%", "margin-inline-start": "8px" }, top: { bottom: "100%", "margin-bottom": "8px" }, bottom: { top: "100%", "margin-top": "8px" } };

/** One action of a SpeedDial. Choosing it closes the others. */
export const SpeedDialAction = (props: SpeedDialActionProps): void => {
  const p = { ...props, ...lookFor("speedDialAction", props) };
  const { label, icon, onClick, enabled, showLabel, parts = {} } = p;
  const { open, tooltipPlacement } = LocalSpeedDial.current;
  const placement = p.labelPlacement ?? tooltipPlacement;
  const button = () => BasicSpeedDialAction({ label, onClick, enabled, modifier: lookOf(p, open).overrideWith(p.modifier) }, icon);
  if (!showLabel) return Tooltip({ title: label, placement: placement as TooltipPlacement }, button);
  Element("span", { modifier: Modifier.css({ position: "relative", display: "flex", "align-items": "center", "justify-content": "center" }), attrs: { role: "none" } }, () => {
    const look = variantModifier("body1").then(forcedEdge()).css({
      position: "absolute", ...SIDES[placement], "background-color": Colors.backgroundPaper, padding: "4px 16px", "white-space": "nowrap", "pointer-events": "none", scale: open ? "1" : "0.5", opacity: open ? "1" : "0",
    }).color(p.colors?.label ?? Colors.textSecondary).borderRadius(Shape.borderRadius).shadow(Shadows[1]).transition(createTransition(["scale", "opacity"], { duration: "shorter", delay: DELAY }));
    // The button has the label as its name already.
    Element("span", { modifier: look.overrideWith(parts.label), attrs: { "aria-hidden": "true" }, text: label });
    button();
  });
};
