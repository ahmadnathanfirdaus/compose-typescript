import {
  BasicStepper, compositionLocalOf, Element, ExpandableContent, Icon, Modifier, px, touchTarget, widgetCss,
  type Content, type ModifierChain, type Step, type StepLabels, type StepNavigation, type StepState, type StepStatus, type WithModifier,
} from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { movesThumb, thumbLook } from "../form/thumb.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { edgeOf, readableOn } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";

/**
 * `done` and `current` are the marks of those steps with `doneContent` and `currentContent` on them, `border` is the line of a mark that
 * is still to come, `line` runs between two of them, and `label` is the quieter text.
 */
export type StepperColors = "current" | "currentContent" | "done" | "doneContent" | "error" | "container" | "content" | "border" | "edge" | "line" | "label";
/** `shape` is for the marks, and `contentPadding` is around the whole. */
export interface StepperLook extends Look<StepperColors, "step" | "mark" | "label" | "description" | "line" | "summary"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { stepper: StepperLook }
}

/** Words of a Stepper. */
export interface StepperLabels extends StepLabels {
  /** Below the marks where there is no room for the names, e.g. "Step 2 of 4". */
  progress: (step: number, count: number) => string;
}
const ENGLISH: StepperLabels = { done: "done", error: "has an error", optional: "optional", progress: (step, count) => `Step ${step} of ${count}` };
/**
 * Words for every Stepper below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalStepperLabels.provides({ done: stringResource("done"), ... })], content);
 */
export const LocalStepperLabels = compositionLocalOf<Partial<StepperLabels>>(() => ({}));

export interface StepItem extends Step {
  /** Instead of the number. */
  icon?: Content;
}
/** `animationSpec` is for the content below a vertical step. */
export interface StepperProps extends WithModifier, StepperLook, Animated {
  steps: readonly StepItem[];
  /** Place of the open step, from 0. The number of steps means that everything is done. */
  current: number;
  /** What the steps are for, for screen readers, e.g. "Order". */
  label: string;
  /** Without it, the steps only show where people are. */
  onStepClick?: (index: number, step: StepItem) => void;
  /** Which steps can be pressed: those before the current one, all of them, or none. */
  navigation?: StepNavigation;
  orientation?: "horizontal" | "vertical";
  /** Only the marks, with the name of the open step below. "auto" does it where the names have no room. Not for vertical steps. */
  compact?: boolean | "auto";
  labels?: Partial<StepperLabels>;
}

/** Not larger than this with large text, or six of them would not fit on a phone. */
const MARK = `min(38px, max(1.75rem, ${Sizes.small} - 6px))`;
/** Around the lines. Smaller where only the marks are left. */
const GAP = "var(--step-gap,8px)";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const ALERT = ["M12 5v8", "M12 18.5h.01"];

const compactRules = (s: string): string =>
  `${s} [data-k-step-text]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}${s} [data-k-step-summary]{display:flex}${s} [data-k-step-list]{--step-gap:5px}`;
const useStepperCss = widgetCss("stepper", [
  "[data-k-step-summary]{display:none}", "[data-k-stepper]{container-type:inline-size}", compactRules("[data-k-stepper=compact]"),
]);
const autoCss = new Map<number, () => void>();
/** The width where the names no longer fit depends on how many there are, and on the size of the text. */
const useAutoCss = (count: number): void => {
  if (!autoCss.has(count)) autoCss.set(count, widgetCss(`stepper-${count}`, [`@container (max-width:${count * 8.5}em){${compactRules(`[data-k-steps="${count}"]`)}}`]));
  autoCss.get(count)!();
};

/** Done steps that can be opened are keys. The others lie flat, because pressing them does nothing. */
const markLook = ({ status, isCurrent, isClickable }: StepState, { shape = Shapes.extraSmall, colors = {} }: StepperLook): ModifierChain => {
  const m = Modifier.css({ position: "relative", display: "grid", "place-items": "center", "flex-shrink": "0", "min-width": MARK, height: MARK, "font-variant-numeric": "tabular-nums", "forced-color-adjust": "none" })
    .css(textCss({ style: Typography.label })).css({ "line-height": "1" });
  const error = colors.error ?? Colors.error;
  const filled = (container: string, content: string): readonly [string, string, string] => [container, content, container];
  const [container, content, border] =
    status === "error" ? (isCurrent ? filled(error, colors.error ? readableOn(error) : Colors.onError) : [colors.container ?? Colors.errorContainer, error, error])
    : isCurrent ? [colors.current ?? Colors.primary, colors.currentContent ?? (colors.current ? readableOn(colors.current) : Colors.onPrimary), colors.current ?? Colors.primaryEdge]
    : status === "done" ? [colors.done ?? Colors.primaryContainer, colors.doneContent ?? (colors.done ? readableOn(colors.done) : Colors.onPrimaryContainer), colors.done ?? Colors.primaryText]
    : [colors.container ?? (isClickable ? Colors.key : "transparent"), colors.label ?? Colors.muted, colors.border ?? Colors.controlOutline];
  if (!isClickable) return m.background(container).color(content).borderRadius(px(shape)).shadow(`0 0 0 1px ${border}`);
  return m.then(thumbLook({ color: container, edge: colors.edge ?? (status === "upcoming" ? Colors.keyEdge : edgeOf(container)), shape, height: Sizes.edgeSmall })).css({ display: "grid" }).color(content);
};

const Mark = (step: StepItem, state: StepState, p: StepperLook): void => {
  Element("span", { modifier: markLook(state, p).overrideWith(p.parts?.mark), attrs: { "aria-hidden": "true", "data-k-step-mark": state.status } }, () => {
    const icon = MARKS[state.status];
    if (step.icon) step.icon();
    else if (icon) Icon(icon, { strokeWidth: 2.75, modifier: Modifier.size("1.15em") });
    else Element("span", { text: String(state.index + 1) });
  });
};
const MARKS: Partial<Record<StepStatus, string | string[]>> = { done: CHECK, error: ALERT };

const useForcedCss = widgetCss("stepper-forced", [
  "@media (forced-colors:active){[data-k-step-mark]{background:Canvas!important;color:CanvasText!important;border:1px solid CanvasText!important;box-shadow:none!important}" +
    "[aria-current=step] [data-k-step-mark]{background:Highlight!important;color:HighlightText!important}[data-k-step-line]{background:CanvasText!important}}",
]);

/**
 * Where people are in something that takes several steps, such as an order. `current` and the content of the open step belong to the app:
 *
 *   Stepper({ label: "Order", steps, current: step.value, onStepClick: (i) => (step.value = i) });
 *
 * With `orientation: "vertical"`, `content` is drawn below the open step.
 */
export const Stepper = (props: StepperProps, content?: (index: number) => void): void => {
  const p = { ...props, ...lookFor("stepper", props) };
  const { steps, colors = {}, parts = {}, compact = "auto" } = p;
  const count = steps.length;
  const isVertical = p.orientation === "vertical";
  const labels = { ...ENGLISH, ...LocalStepperLabels.current, ...p.labels };
  useStepperCss();
  useForcedCss();
  if (!isVertical && compact === "auto") useAutoCss(count);
  const quiet = colors.label ?? Colors.muted;

  const Texts = (step: StepItem, { isCurrent, status }: StepState) => {
    Element("span", { modifier: Modifier.css({ display: "grid", "min-width": "0", "overflow-wrap": "anywhere", "text-align": "start" }), attrs: { "data-k-step-text": "" } }, () => {
      Element("span", {
        modifier: Modifier.css(textCss({ style: { ...Typography.label, fontWeight: isCurrent ? 700 : 550 } }))
          .color(status === "error" ? colors.error ?? Colors.error : isCurrent || status === "done" ? colors.content ?? Colors.onSurface : quiet).overrideWith(parts.label),
        text: step.label,
      });
      const words = step.description ?? (step.optional ? labels.optional : undefined);
      if (words) {
        // Whoever cannot see it hears that it is optional in any case.
        Element("span", {
          modifier: Modifier.css(textCss({ style: Typography.labelSmall })).css({ "font-weight": "400" }).color(quiet).overrideWith(parts.description), text: words,
          attrs: { "aria-hidden": step.description ? null : "true" },
        });
      }
    });
  };
  const line = (state: StepState): ModifierChain =>
    Modifier.background(state.status === "done" ? colors.done ?? Colors.primaryText : colors.line ?? Colors.outline).css({ "border-radius": "1px" }).attr("data-k-step-line", "")
      .then(isVertical ? Modifier.css({ width: "2px", "min-height": "16px", "justify-self": "center", flex: "none" }) : Modifier.css({ height: "2px", flex: "1 1 12px", "min-width": "5px" })).overrideWith(parts.line);

  const header = (_: StepItem, { isClickable }: StepState): ModifierChain => {
    let m = Modifier.css({ position: "relative", display: "flex", "align-items": "center", gap: isVertical ? "12px" : "8px", "min-width": "0" }).borderRadius(Shapes.extraSmall)
      .heightIn({ min: isVertical ? Sizes.small : Sizes.control });
    if (isClickable) m = m.css({ cursor: "pointer" }).then(movesThumb(Sizes.edgeSmall, true)).then(touchTarget());
    return m.overrideWith(parts.step);
  };
  const open = steps[Math.min(p.current, count - 1)];

  Element("div", {
    modifier: Modifier.fillMaxWidth().css(textCss({ style: Typography.body })).overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(p.modifier),
    attrs: { "data-k-stepper": !isVertical && compact === true ? "compact" : "", "data-k-steps": !isVertical && compact === "auto" ? count : null },
  }, () => {
    BasicStepper<StepItem>({
      steps, current: p.current, label: p.label, onStepClick: p.onStepClick, navigation: p.navigation, labels,
      listModifier: Modifier.css({ display: "flex", "flex-direction": isVertical ? "column" : "row", margin: "0", padding: "0", "list-style": "none", gap: isVertical ? "4px" : GAP }).attr("data-k-step-list", ""),
      stepModifier: (_, { index }) => (isVertical
        ? Modifier.css({ display: "grid", "grid-template-columns": `${MARK} minmax(0, 1fr)`, "column-gap": "12px", "row-gap": index < count - 1 ? "4px" : "0" })
        : Modifier.css({ display: "flex", "align-items": "center", gap: GAP, "min-width": "0", flex: index < count - 1 ? "1 1 auto" : "0 1 auto" })),
      headerModifier: (step, state) => (isVertical ? header(step, state).css({ "grid-column": "1 / -1", "justify-self": "start" }) : header(step, state)),
      after: (_, state) => {
        const isLast = state.index === count - 1;
        if (!isLast) Element("span", { modifier: line(state), attrs: { "aria-hidden": "true" } });
        // The last step has no line, so there is no row, and no gap before it, without its content.
        if (isVertical && content) {
          ExpandableContent(state.isCurrent, () => content(state.index), {
            modifier: Modifier.css({ "grid-column": "2", "min-width": "0" }).padding({ top: isLast ? 8 : 4, bottom: isLast ? 0 : 16 }), animationSpec: motionOf(p, "medium"),
          });
        }
      },
    }, (step, state) => {
      Mark(step, state, p);
      Texts(step, state);
    });
    if (isVertical || !open) return;
    // The list says all of this already, so it is only for the eyes.
    Element("div", {
      modifier: Modifier.css({ "flex-wrap": "wrap", "align-items": "baseline", "column-gap": "8px" }).padding({ top: 8 }).overrideWith(parts.summary),
      attrs: { "data-k-step-summary": "", "aria-hidden": "true" },
    }, () => {
      Element("span", { modifier: Modifier.css(textCss({ style: Typography.titleSmall })), text: open.label });
      Element("span", { modifier: Modifier.css(textCss({ style: Typography.bodySmall })).color(quiet), text: labels.progress(Math.min(p.current + 1, count), count) });
    });
    if (content && p.current < count) content(p.current);
  });
};
