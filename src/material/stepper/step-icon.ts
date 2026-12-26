import { Element, Modifier, type ModifierChain, type WithModifier } from "../../framework.ts";
import { DISC_DONE, TRIANGLE_ERROR } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { Colors, createTransition, TextStyles } from "../theme/theme.ts";
import { LocalStep, LocalStepper } from "./local-stepper.ts";

export interface StepIconProps extends WithModifier {
  /** Instead of the number of the step. Where a step is done or wrong, the mark for that takes its place. */
  text?: string;
}
/** The disc of a step with its number, a check mark when it is done, or a triangle where something is wrong. */
export const StepIcon = ({ text, modifier }: StepIconProps = {}): void => {
  const { colors = {}, parts = {} } = LocalStepper.current;
  const { state, isDone, isWrong } = LocalStep.current;
  const color = isWrong ? colors.error ?? Colors.errorText : isDone || state.isCurrent ? colors.active ?? Colors.primaryText : colors.icon ?? Colors.textDisabled;
  const look: ModifierChain = Modifier.css({ display: "block" }).color(color).transition(createTransition("color", { duration: "shortest" })).overrideWith(parts.stepIcon).overrideWith(modifier);
  if (isWrong) return SvgIcon(TRIANGLE_ERROR, { modifier: look });
  if (isDone) return SvgIcon(DISC_DONE, { modifier: look });
  SvgIcon(() => {
    Element("circle", { attrs: { cx: 12, cy: 12, r: 12 } });
    Element("text", {
      modifier: Modifier.css({ fill: colors.activeContent ?? Colors.primaryContrastText, "font-size": TextStyles.caption.fontSize as string, "font-family": TextStyles.caption.fontFamily!, "font-weight": "400", "letter-spacing": "normal" }),
      attrs: { x: 12, y: 12, "text-anchor": "middle", "dominant-baseline": "central" }, text: text ?? String(state.index + 1),
    });
  }, { modifier: look });
};
