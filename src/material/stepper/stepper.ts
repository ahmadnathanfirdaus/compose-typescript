import { BasicStepper, CompositionLocalProvider, Element, Modifier, type Content, type ModifierChain, type StepLabels, type StepState, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { LocalStep, LocalStepper } from "./local-stepper.ts";
import { LINE } from "./step-content.ts";
import { StepButton, StepLabel } from "./step-label.ts";

export interface StepItem {
  /** Unique within the stepper. The label by default. */
  id?: string;
  label: string;
  /** Below the label, such as what is wrong. */
  description?: string;
  /** It can be left out. */
  optional?: boolean;
  /** Default: those before `activeStep`, unless the stepper is `nonLinear` */
  completed?: boolean;
  /** Something has to be corrected. */
  error?: boolean;
  /** false for a step that cannot be opened. */
  enabled?: boolean;
  /** Its StepContent is open all the time. */
  expanded?: boolean;
}

/** `active` is the disc of the steps that are open or done, with `activeContent` on it, and `icon` that of the others. `label` is the quieter text. */
export interface StepperDefaults extends Look<"container" | "content" | "active" | "activeContent" | "icon" | "label" | "error" | "line", "step" | "stepIcon" | "iconContainer" | "labelContainer" | "label" | "optional" | "content" | "connector"> {
  /** Default: "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** The labels are below the discs, or before them in a vertical one. */
  alternativeLabel?: boolean;
  /** What screen readers hear after the name of a step. Default: "completed", "error", "optional" */
  labels?: Partial<StepLabels>;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { stepper: StepperDefaults }
}
export interface StepperProps<T extends StepItem = StepItem> extends WithModifier, StepperDefaults {
  /** All steps in their order. A `label` is enough, and each says for itself what is wrong, done, or can be left out. */
  steps: readonly T[];
  /** Place of the open step, from 0. The number of steps means that everything is done. */
  activeStep: number;
  /** What the steps are for, for screen readers, e.g. "Order". */
  contentDescription: string;
  /** Makes buttons out of the steps: those that are done, or all of them with `nonLinear`. */
  onStepClick?: (index: number, step: T) => void;
  /** The steps can be done in any order. Then `completed` of each step says which are done. */
  nonLinear?: boolean;
  /** Between two steps. null leaves it out. Default: a line */
  connector?: Content | null;
}

const ENGLISH: StepLabels = { done: "completed", error: "error", optional: "optional" };

const placeOf = (index: number, count: number, isVertical: boolean, isAlternative: boolean, hasLine: boolean): ModifierChain => {
  if (isVertical) return isAlternative ? Modifier.css({ display: "flex", "flex-direction": "column" }) : Modifier;
  if (isAlternative) return Modifier.css({ flex: "1", position: "relative" });
  let m = Modifier;
  if (!hasLine) m = m.css({ "padding-inline-start": "8px" });
  else m = m.css({ flex: "1 1 auto", display: "grid", "grid-template-columns": "1fr auto", "align-items": "center", gap: "8px" });
  return index === count - 1 ? m.css({ "padding-inline-end": "8px" }) : m;
};

const Connector = (p: StepperDefaults & { connector?: Content }): void => {
  const isVertical = p.orientation === "vertical";
  let m = Modifier.css({ flex: "1 1 auto" });
  if (isVertical) m = m.css(p.alternativeLabel ? { "margin-inline-start": "auto", "margin-inline-end": "12px" } : { "margin-inline-start": "12px" });
  else if (p.alternativeLabel) m = m.css({ position: "absolute", top: "12px", "inset-inline-start": "calc(-50% + 20px)", "inset-inline-end": "calc(50% + 20px)" });
  Element("div", { modifier: m.overrideWith(p.parts?.connector), attrs: { "aria-hidden": "true" } }, p.connector ?? (() => {
    const line = `1px solid ${p.colors?.line ?? LINE}`;
    Element("span", { modifier: Modifier.css({ display: "block", ...(isVertical ? { "border-inline-start": line, "min-height": "24px" } : { "border-top": line }) }) });
  }));
};

/**
 * Where people are in something with several steps, such as an order. Which one is open belongs to the app:
 *
 *   Stepper({ contentDescription: "Order", activeStep: step.value, steps: [{ label: "Address" }, { label: "Payment" }, { label: "Check" }] });
 *
 * With content it draws every step itself, with StepLabel, or StepButton for one that can be pressed, and below it a StepContent when it
 * is vertical:
 *
 *   Stepper({ contentDescription: "Order", orientation: "vertical", activeStep: step.value, steps }, (item) => {
 *     StepLabel();
 *     StepContent(() => { Typography(item.text); Button({ onClick: next }, () => Typography("Continue")); });
 *   });
 */
export const Stepper = <T extends StepItem>(props: StepperProps<T>, content?: (step: T, state: StepState) => void): void => {
  const p: StepperProps<T> = { ...props, ...lookFor("stepper", props) };
  const { steps, activeStep, orientation = "horizontal", alternativeLabel = false, nonLinear = false, connector, onStepClick, colors = {}, parts = {}, textStyle } = p;
  const isVertical = orientation === "vertical";
  const isDone = (step: StepItem, index: number) => step.completed ?? (!nonLinear && index < activeStep);
  const items = steps.map((step, index) => ({
    id: step.id, label: step.label, optional: step.optional, enabled: step.enabled, status: step.error ? "error" as const : isDone(step, index) ? "done" as const : index === activeStep ? "current" as const : "upcoming" as const,
  }));
  let list = Modifier.css({ display: "flex", "list-style": "none", margin: "0", padding: "0", "flex-direction": isVertical ? "column" : "row", "align-items": alternativeLabel ? (isVertical ? "flex-end" : "flex-start") : isVertical ? "stretch" : "center" });
  if (!isVertical && !alternativeLabel) list = list.css({ gap: "8px" });
  let m = Modifier;
  if (colors.container) m = m.css({ "background-color": colors.container });
  BasicStepper({
    steps: items, current: activeStep, label: p.contentDescription, onStepClick: onStepClick && ((index) => onStepClick(index, steps[index])), navigation: nonLinear ? "free" : "back",
    labels: { ...ENGLISH, ...p.labels }, hasOwnHeaders: true, modifier: m.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(p.modifier), listModifier: list,
    stepModifier: (_, { index, count }) => placeOf(index, count, isVertical, alternativeLabel, index > 0 && connector !== null).overrideWith(parts.step),
  }, (_, state) => {
    const step = steps[state.index];
    const scope = { step, state, isDone: isDone(step, state.index), isWrong: step.error === true, isLast: state.index === state.count - 1 };
    CompositionLocalProvider([LocalStepper.provides({ isVertical, alternativeLabel, colors, parts, textStyle }), LocalStep.provides(scope)], () => {
      if (state.index && connector !== null) Connector({ orientation, alternativeLabel, colors, parts, connector });
      if (content) content(step, state);
      else if (onStepClick) StepButton();
      else StepLabel();
    });
  });
};
