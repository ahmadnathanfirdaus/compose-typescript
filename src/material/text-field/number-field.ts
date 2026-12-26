import { BasicNumberStepper, Element, Modifier, rememberField, type BasicNumberStepperProps, type Field, type ModifierChain, type StepButtonState } from "../../framework.ts";
import { onlyGiven } from "../form/control-message.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { controlModifier } from "../form/form-css.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { FormLabel } from "../form/form-label.ts";
import { DOWN, MINUS, PLUS, UP } from "../form/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition, dense, Shape, TextStyles } from "../theme/theme.ts";
import { contrastTextOn, lightDark } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";
import { FieldFrame, type FrameProps } from "./field-frame.ts";
import { geometryOf, inputPadding, type FieldColors, type FieldDefaults, type FieldParts } from "./field-look.ts";

/** `increase` and `decrease` are the two buttons. */
export interface NumberFieldDefaults extends Look<FieldColors, FieldParts | "increase" | "decrease">, FieldDefaults {
  /** "end" has two small buttons one above the other, and "sides" one on either side, which are easier to press with a finger. Default: "end" */
  buttons?: "end" | "sides";
  /** Names of the two buttons for screen readers. Default: "Increase" and "Decrease" */
  increaseLabel?: string;
  /** See `increaseLabel`. */
  decreaseLabel?: string;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { numberField: NumberFieldDefaults }
}
export interface NumberFieldProps extends Omit<FrameProps, "colors" | "parts">, NumberFieldDefaults,
  Pick<BasicNumberStepperProps, "value" | "onValueChange" | "min" | "max" | "step" | "largeStep" | "locale" | "valueText" | "readOnly" | "name"> {}

/** Draws the sign on a button. */
const sign = (up: string, down: string) => ({ direction }: StepButtonState): void => SvgIcon(direction === "increase" ? up : down);
const bare = Modifier.css({ border: "0", margin: "0", "background-color": "transparent", appearance: "none", width: "100%", "min-width": "0", height: "auto", "min-height": "1.4375em", "box-sizing": "content-box" });

const stepper = (p: NumberFieldProps, enabled: boolean, field: Field, look: Pick<BasicNumberStepperProps, "modifier" | "inputModifier" | "buttonModifier">, button: (state: StepButtonState) => void, between?: () => void): void => {
  BasicNumberStepper({
    ...look, value: p.value, onValueChange: p.onValueChange, min: p.min, max: p.max, step: p.step, largeStep: p.largeStep, locale: p.locale, valueText: p.valueText, name: p.name, enabled, readOnly: p.readOnly,
    required: p.required, field, increaseLabel: p.increaseLabel ?? "Increase", decreaseLabel: p.decreaseLabel ?? "Decrease",
  }, button, between);
};

/** Pressing it leaves the focus where it is, and holding it goes on. */
const pressable = (isEnabled: boolean): ModifierChain => {
  const m = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", cursor: isEnabled ? "pointer" : "default" }).color(isEnabled ? Colors.actionActive : Colors.actionDisabled)
    .transition(createTransition("background-color", { duration: "shortest" }));
  return isEnabled ? m.then(ripple()) : m;
};

const AtTheEnd = (p: NumberFieldProps, enabled: boolean): void => {
  const { size = "medium", parts = {}, colors = {}, startAdornment, endAdornment } = p;
  const isSmall = size === "small";
  const content = colors.icon ?? (colors.container ? contrastTextOn(colors.container) : undefined);
  // One above the other, while the number comes between them for a screen reader.
  const button = ({ direction, isEnabled }: StepButtonState) => {
    let m = pressable(isEnabled).css({
      "grid-area": direction === "increase" ? "1 / 3" : "2 / 3", "border-inline-start": `1px solid ${Colors.divider}`, "border-radius": "2px", padding: `0 ${isSmall ? 5 : 8}px`, "min-height": "0", overflow: "hidden",
      "background-color": "transparent", [ICON_SIZE]: isSmall ? "1.25rem" : "1.5rem",
    });
    if (isEnabled) m = m.hover((at) => at.css({ "background-color": Colors.actionHover }));
    if (content && isEnabled) m = m.color(content);
    return m.overrideWith(parts[direction]);
  };
  FieldFrame({ ...p, endAdornment: undefined }, enabled, true, ({ field, modifier, around }) => {
    Element("div", { modifier }, () => around(() => {
      stepper(p, enabled, field, {
        modifier: Modifier.css({ display: "grid", "grid-template": "1fr 1fr / minmax(0,1fr) auto auto", flex: "1 1 auto", "align-self": "stretch", "min-width": "0" }),
        inputModifier: bare.css({ "grid-area": "1 / 1 / 3 / 2", "align-self": "center", "box-sizing": "border-box", ...inputPadding(p, { hasStart: startAdornment !== undefined, hasEnd: endAdornment !== undefined }) }).overrideWith(parts.input),
        buttonModifier: button,
      }, sign(UP, DOWN), endAdornment === undefined ? undefined : () => {
        Element("span", { modifier: Modifier.css({ "grid-area": "1 / 2 / 3 / 3", "align-self": "center", "margin-inline": `8px ${geometryOf(p).side}px`, "white-space": "nowrap" }).color(content ?? Colors.textSecondary).overrideWith(parts.endAdornment) }, () => {
          if (typeof endAdornment === "string") Typography(endAdornment, { as: "span" });
          else InheritText(endAdornment);
        });
      });
    }));
  });
};

const AtTheSides = (p: NumberFieldProps, enabled: boolean): void => {
  const { size = "medium", parts = {}, colors = {} } = p;
  const isSmall = size === "small";
  const field = rememberField({ label: p.label, error: p.error, supportingText: p.helperText });
  const line = field.isInvalid ? colors.error ?? Colors.errorText : colors.border ?? lightDark("rgb(0 0 0/.23)", "rgb(255 255 255/.23)");
  const corner = typeof p.shape === "number" ? `${p.shape}px` : p.shape ?? Shape.borderRadius;
  const button = ({ direction, isEnabled }: StepButtonState) => {
    const isFirst = direction === "decrease";
    let m = pressable(isEnabled).css({
      border: `1px solid ${colors.border ?? Colors.divider}`, [`border-inline-${isFirst ? "end" : "start"}-width`]: "0", padding: `0 ${isSmall ? 9 : 15}px`, "background-color": Colors.actionHover,
      "border-radius": "0", [`border-start-${isFirst ? "start" : "end"}-radius`]: corner, [`border-end-${isFirst ? "start" : "end"}-radius`]: corner, [ICON_SIZE]: isSmall ? "1.25rem" : "1.5rem",
    });
    if (isEnabled) m = m.color(colors.icon ?? Colors.textPrimary).hover((at) => at.css({ "background-color": Colors.actionSelected }));
    return m.overrideWith(parts[direction]);
  };
  // As wide as the longest number, so the buttons stay in place.
  const digits = Math.max(2, ...[p.min, p.max, p.value].map((n) => String(n ?? "").length)) + 1;
  const color = colors.content ?? (colors.container ? contrastTextOn(colors.container) : enabled ? Colors.textPrimary : Colors.textDisabled);
  const accent = field.isInvalid ? line : "var(--m-accent)";
  const { top, bottom, steps } = geometryOf({ variant: "outlined", size });
  let input = bare.then(variantModifier("body1")).css({
    "line-height": "1.4375em", "text-align": "center", width: `${digits}ch`, flex: "1 1 auto", "border-radius": "0", padding: `max(0px, ${dense(top - 1, steps)}) 13px max(0px, ${dense(bottom - 1, steps)})`, "font-variant-numeric": "tabular-nums",
    "background-color": colors.container ?? "transparent",
  }).color(color).border(1, enabled ? line : Colors.actionDisabled).overrideWith(lookModifier({ contentPadding: p.contentPadding, textStyle: p.textStyle }));
  // The line is the ring here, as in every other field.
  if (enabled) input = input.focus((at) => at.css({ "border-color": accent, "box-shadow": `inset 0 0 0 1px ${accent}`, outline: "none", "z-index": "1" }));
  if (enabled && !field.isInvalid && !colors.border) input = input.hover((at) => at.css({ "border-color": Colors.textPrimary }));

  Element("div", {
    modifier: controlModifier({ color: p.color, isInvalid: field.isInvalid, isEnabled: enabled, colors: { focused: colors.focused, error: colors.error } })
      .css({ display: "inline-flex", "flex-direction": "column", "vertical-align": "top", "max-width": "100%", ...(p.fullWidth && { width: "100%" }), ...(p.margin === "normal" ? { "margin-top": "16px", "margin-bottom": "8px" } : p.margin === "dense" ? { "margin-top": "8px", "margin-bottom": "4px" } : {}) })
      .overrideWith(p.modifier),
  }, () => {
    FormLabel(p.label, {
      field, required: p.required, enabled, invalid: field.isInvalid, colors: { content: colors.label ?? (enabled ? Colors.textPrimary : Colors.textDisabled), ...(colors.error && { error: colors.error }) },
      textStyle: { fontSize: "0.875rem", fontWeight: TextStyles.subtitle2.fontWeight, lineHeight: 1.5 }, modifier: Modifier.css({ width: "max-content", "max-width": "100%", "margin-bottom": "4px" }).overrideWith(parts.label),
    });
    stepper(p, enabled, field, { modifier: Modifier.css({ display: "flex", "border-radius": corner }).overrideWith(parts.field), inputModifier: input.overrideWith(parts.input), buttonModifier: button }, sign(PLUS, MINUS));
    FormHelperText(field.message, { field, invalid: field.isInvalid, enabled, size, animationSpec: p.animationSpec, modifier: parts.helperText, colors: onlyGiven({ content: colors.helperText, error: colors.error }) });
  });
};

/**
 * A number, with two buttons that change it by one step. The arrow keys do the same, and Page Up and Page Down go ten steps:
 *
 *   NumberField({ label: "Guests", min: 1, max: 20, ...form.field("guests") });
 *
 * It knows how the language of the page writes numbers. While what is typed is no number, `value` stays at the last one.
 */
export const NumberField = (props: NumberFieldProps): void => {
  const p: NumberFieldProps = { ...props, ...lookFor("numberField", props) };
  const enabled = isEnabledHere(p.enabled);
  if (p.buttons === "sides") AtTheSides(p, enabled);
  else AtTheEnd(p, enabled);
};
