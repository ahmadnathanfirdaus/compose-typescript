import { Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";
import { lightDark } from "../theme/tones.ts";
import { Collapse } from "../transitions/transitions.ts";
import { LocalStep, LocalStepper } from "./local-stepper.ts";

/** Internal: between two steps. */
export const LINE = lightDark(Colors.grey400, Colors.grey600);

/** What belongs to a step of a vertical Stepper. It opens below the label while the step is open, or always with `expanded` on the step. */
export const StepContent = (content: Content, { modifier }: WithModifier = {}): void => {
  const { alternativeLabel, colors = {}, parts = {} } = LocalStepper.current;
  const { step, state, isLast } = LocalStep.current;
  // Half of a disc, and the room between the disc and the label.
  const [near, far] = alternativeLabel ? ["end", "start"] : ["start", "end"];
  let m = Modifier.css({ [`margin-inline-${near}`]: "12px", [`padding-inline-${near}`]: "20px", [`padding-inline-${far}`]: "8px" });
  if (!isLast) m = m.css({ [`border-inline-${near}`]: `1px solid ${colors.line ?? LINE}` });
  Element("div", { modifier: m.overrideWith(parts.content).overrideWith(modifier) }, () => {
    Collapse(state.isCurrent || step.expanded === true, content, { timeout: "auto" });
  });
};
