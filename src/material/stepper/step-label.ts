import { BasicStepHeader, Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookModifier } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition, FontWeights, Shape } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { LocalStep, LocalStepper } from "./local-stepper.ts";
import { StepIcon } from "./step-icon.ts";

export interface StepLabelProps extends WithModifier {
  /** Below the label, quieter. Default: the `description` of the step, or that it can be left out */
  optional?: string | Content;
  /** Instead of the disc with the number. */
  icon?: Content;
}

const rowOf = (isVertical: boolean, isAlternative: boolean): ModifierChain => {
  let m = Modifier.css({ display: "flex", "align-items": "center" });
  if (isVertical) m = m.css({ "text-align": "start", padding: "8px 0" });
  return isAlternative ? m.css({ "flex-direction": isVertical ? "row-reverse" : "column" }) : m;
};

/** The disc, the label, and what is below it. */
const inside = (label: string | Content | undefined, { optional, icon = () => StepIcon() }: StepLabelProps): Content => () => {
  const { isVertical, alternativeLabel, colors = {}, parts = {}, textStyle } = LocalStepper.current;
  const { step, state, isDone, isWrong } = LocalStep.current;
  const isStrong = state.isCurrent || isDone;
  const below = optional ?? step.description;
  let disc = Modifier.css({ display: "flex", "flex-shrink": "0" });
  if (!alternativeLabel) disc = disc.css({ "padding-inline-end": "8px" });
  else if (isVertical) disc = disc.css({ "padding-inline-start": "8px" });
  Element("span", { modifier: disc.overrideWith(parts.iconContainer), attrs: { "aria-hidden": "true" } }, icon);
  const quiet = colors.label ?? Colors.textSecondary;
  const words = Modifier.css({ width: "100%", ...(alternativeLabel && { "text-align": isVertical ? "end" : "center" }) }).color(quiet);
  Element("span", { modifier: words.overrideWith(parts.labelContainer) }, () => {
    let look = variantModifier("body2").css({ display: "block" }).transition(createTransition("color", { duration: "shortest" }));
    if (isStrong) look = look.color(colors.content ?? Colors.textPrimary).css({ "font-weight": FontWeights.medium });
    if (isWrong) look = look.color(colors.error ?? Colors.errorText);
    if (alternativeLabel && !isVertical) look = look.css({ "margin-top": "16px" });
    const own = label ?? step.label;
    Element("span", { modifier: look.overrideWith(lookModifier({ textStyle })).overrideWith(parts.label), ...(typeof own === "string" && { text: own }) }, typeof own === "string" ? undefined : () => InheritText(own));
    if (typeof below === "string") Typography(below, { variant: "caption", as: "span", color: isWrong && below === step.description ? colors.error ?? "error" : quiet, modifier: parts.optional });
    else if (below) InheritText(below);
  });
};

/** What shows a step, without a way to press it. Without a label it takes that of the step: `StepLabel()`. */
export const StepLabel = (label?: string | Content, p: StepLabelProps = {}): void => {
  const { isVertical, alternativeLabel } = LocalStepper.current;
  BasicStepHeader({ clickable: false, modifier: rowOf(isVertical, alternativeLabel).overrideWith(p.modifier) }, inside(label, p));
};

/**
 * A StepLabel that can be pressed, where the `onStepClick` of the stepper and its `nonLinear` allow it. The step that is open, and those that cannot
 * be opened yet, are text.
 */
export const StepButton = (label?: string | Content, p: StepLabelProps = {}): void => {
  const { isVertical, alternativeLabel } = LocalStepper.current;
  const { state } = LocalStep.current;
  let m = rowOf(isVertical, alternativeLabel);
  if (state.isClickable) {
    // Room around it that can be pressed too, without moving anything.
    m = m.css({ position: "relative", cursor: "pointer", "box-sizing": "content-box", color: "inherit", "outline-offset": "-2px", ...(isVertical ? { padding: "16px 8px", margin: "-8px" } : { padding: "24px 16px", margin: "-24px -16px" }) }).borderRadius(Shape.borderRadius);
    if (alternativeLabel) m = m.css({ width: "100%" });
    m = m.then(ripple({ color: Colors.actionActive }));
  }
  BasicStepHeader({ modifier: m.overrideWith(p.modifier) }, inside(label, p));
};
