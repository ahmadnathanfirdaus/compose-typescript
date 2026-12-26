import { flushSync, key, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { visuallyHidden } from "../../foundation/announcement.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { BasicButton } from "../choice/button.ts";

export type StepStatus = "done" | "current" | "upcoming" | "error";
export interface Step {
  /** Unique within the stepper. The label by default. */
  id?: string;
  label: string;
  description?: string;
  /** Can be left out. */
  optional?: boolean;
  /** Follows from `current` when left out: done before it, upcoming after it. Pass "error" where something has to be corrected. */
  status?: StepStatus;
  /** false for a step that cannot be opened, whatever `navigation` says. */
  enabled?: boolean;
}
export interface StepState {
  index: number;
  count: number;
  status: StepStatus;
  /** Open now. Its status can still be "error". */
  isCurrent: boolean;
  /** It is a button. */
  isClickable: boolean;
}

/** Which steps can be opened by pressing them: those before the current one, all of them, or none. */
export type StepNavigation = "back" | "free" | "none";

/** Read by screen readers after the name of a step. */
export interface StepLabels {
  done: string;
  error: string;
  optional: string;
}

export interface BasicStepperProps<T extends Step = Step> extends WithModifier {
  steps: readonly T[];
  /** Place of the open step, from 0. The number of steps means that everything is done. */
  current: number;
  /** What the steps are for, for screen readers, e.g. "Order". */
  label: string;
  /** Without it, the steps only show where people are. */
  onStepClick?: (index: number, step: T) => void;
  navigation?: StepNavigation;
  labels: StepLabels;
  listModifier?: ModifierChain;
  /** For the list item around a step. */
  stepModifier?: (step: T, state: StepState) => ModifierChain;
  /** For the button, or the plain element of a step that cannot be opened. */
  headerModifier?: (step: T, state: StepState) => ModifierChain;
  /** Next to the header in the same list item, such as a line, or the form of the open step. */
  after?: (step: T, state: StepState) => void;
  /** Leaves the header out, so `content` fills the whole list item and puts a BasicStepHeader() where it wants one. */
  hasOwnHeaders?: boolean;
}

const stateOf = (p: BasicStepperProps, index: number): StepState => {
  const { steps, current, navigation = "back" } = p;
  const { status, enabled = true } = steps[index];
  const isCurrent = index === current;
  const isOpenable = navigation === "free" || (navigation === "back" && index < current);
  return {
    index, count: steps.length, isCurrent, status: status ?? (index < current ? "done" : isCurrent ? "current" : "upcoming"),
    isClickable: Boolean(p.onStepClick) && enabled && isOpenable && !isCurrent,
  };
};

interface StepScope {
  state: StepState;
  /** What screen readers say after the name. */
  words: string;
  open: () => void;
}
const LocalStep = compositionLocalOf<StepScope>(() => {
  throw new Error("BasicStepHeader has to be inside a BasicStepper.");
});

export interface BasicStepHeaderProps extends WithModifier {
  /** false for one that only shows the step, also where it could be opened. */
  clickable?: boolean;
}
/** The name of a step: a button where the step can be opened, and text otherwise. For a BasicStepper with `hasOwnHeaders`. */
export const BasicStepHeader = (p: BasicStepHeaderProps, content: Content): void => {
  const { state, words, open } = LocalStep.current;
  const isButton = state.isClickable && p.clickable !== false;
  const draw: Content = () => {
    content();
    if (words) Element("span", { modifier: visuallyHidden, text: `, ${words}` });
  };
  const m = Modifier.attrs({ "aria-current": state.isCurrent ? "step" : undefined }).then(p.modifier);
  // The words stay the same when a step turns into a button, but the element has to be another one.
  key(isButton, () => {
    if (isButton) BasicButton({ modifier: m, onClick: open }, draw);
    else Element("div", { modifier: m }, draw);
  });
};

/** The steps of something longer, as an ordered list. A step that can be opened is a button, and the others are text. */
export const BasicStepper = <T extends Step>(p: BasicStepperProps<T>, content: (step: T, state: StepState) => void): void => {
  const { steps, labels } = p;
  const list = rememberElementRef();
  const open = (index: number, step: T) => {
    p.onStepClick?.(index, step);
    flushSync();
    // The button became the open step, which is a plain element. Without this, the keyboard would start again at the top of the page.
    const current = list.current?.querySelector<HTMLElement>("[aria-current=step]");
    if (!current || document.activeElement !== document.body) return;
    current.tabIndex = -1;
    current.focus({ preventScroll: true });
  };
  Element("nav", { modifier: Modifier.attr("aria-label", p.label).then(p.modifier) }, () => {
    Element("ol", { modifier: Modifier.attr("role", "list").ref(list).then(p.listModifier) }, () => {
      steps.forEach((step, index) => key(step.id ?? step.label, () => {
        const state = stateOf(p as unknown as BasicStepperProps, index);
        const words = [state.status === "done" && labels.done, state.status === "error" && labels.error, step.optional && labels.optional].filter(Boolean).join(", ");
        const inside = () => content(step, state);
        Element("li", { modifier: p.stepModifier?.(step, state) }, () => CompositionLocalProvider([LocalStep.provides({ state, words, open: () => open(index, step) })], () => {
          if (p.hasOwnHeaders) inside();
          else BasicStepHeader({ modifier: p.headerModifier?.(step, state) }, inside);
          p.after?.(step, state);
        }));
      }));
    });
  });
};
