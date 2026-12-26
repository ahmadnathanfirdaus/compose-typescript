import { BasicNumberStepper, Element, Icon, Modifier, rememberId, touchTarget, type BasicNumberStepperProps, type StepButtonState } from "../../framework.ts";
import { FieldFrame, type FieldProps } from "../form/field.ts";
import { stillWell, useFieldCss, type FieldColors, type FieldParts } from "../form/field-look.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { PRESSED, raised } from "../look/relief.ts";
import { Colors, Shapes, Sizes } from "../theme/theme.ts";

/** `key` is a button, `icon` the sign on it, and `edge` its side. The rest is as for a TextField. */
export interface NumberStepperLook extends Look<FieldColors | "key" | "edge", Exclude<FieldParts, "counter" | "prefix"> | "decrease" | "increase"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { numberStepper: NumberStepperLook }
}

export interface NumberStepperProps extends FieldProps, NumberStepperLook,
  Pick<BasicNumberStepperProps, "value" | "onValueChange" | "min" | "max" | "step" | "largeStep" | "locale" | "valueText" | "readOnly"> {
  /** Names of the two buttons for screen readers. "Decrease" and "Increase" by default. */
  decreaseLabel?: string;
  increaseLabel?: string;
  /** After the number and not a part of it, e.g. "kg". */
  suffix?: string;
  /** As wide as the place it is in, with the number in the middle. */
  fill?: boolean;
}

const SIGNS = { decrease: "M6 12h12", increase: ["M6 12h12", "M12 6v12"] };
/** Room for the edge of the keys inside of the well. */
const PADDING = 4;

/**
 * A number that people mostly change by a few steps: guests, pieces, minutes. It takes typing as well. For any other number, such as a
 * price, take a TextField, and for a rough one a Slider.
 */
export const NumberStepper = (props: NumberStepperProps): void => {
  const p = { ...props, ...lookFor("numberStepper", props) };
  const { colors = {}, parts = {}, enabled, readOnly } = p;
  const [messageId, inputId, labelId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  useFieldCss();
  const isInvalid = Boolean(p.error);
  const well = stillWell("outlined", { isInvalid, isEnabled: enabled, isReadOnly: readOnly }, { ...p, contentPadding: p.contentPadding ?? PADDING, parts: undefined });
  const side = `calc(${Sizes.control} - ${2 * PADDING + 2}px)`;
  const key = ({ direction, isEnabled }: StepButtonState) => {
    const face = raised({ color: colors.key, contentColor: colors.icon, edge: colors.edge, height: Sizes.edgeSmall, shape: `calc(${Shapes.small} - ${PADDING - 1}px)` })
      .css({ display: "grid", "place-items": "center", "flex-shrink": "0", padding: "0" }).size(side).then(touchTarget());
    const m = colors.key ? face : face.border(1, Colors.outline);
    return (isEnabled ? m : m.overrideWith(Modifier.css({ ...PRESSED, cursor: "not-allowed", opacity: "0.5" }))).overrideWith(parts[direction]);
  };
  const frame = p.fill ? p : { ...p, modifier: Modifier.width("fit-content").css({ "max-width": "100%" }).overrideWith(p.modifier) };
  // As wide as the longest number, so the keys stay in place.
  const digits = Math.max(2, ...[p.min, p.max, p.value].map((n) => String(n ?? "").length));
  FieldFrame(frame, messageId, () => {
    BasicNumberStepper({
      value: p.value, onValueChange: p.onValueChange, min: p.min, max: p.max, step: p.step, largeStep: p.largeStep, locale: p.locale, valueText: p.valueText,
      decreaseLabel: p.decreaseLabel ?? "Decrease", increaseLabel: p.increaseLabel ?? "Increase", name: p.name, enabled, readOnly, required: p.required, invalid: isInvalid,
      label: p.hideLabel ? p.label : undefined, field: { id: inputId, labelId: p.hideLabel ? null : labelId, messageId: p.error || p.supportingText ? messageId : null },
      modifier: well.css({ display: "flex", "align-items": "center", gap: "2px", cursor: "text", ...(!p.fill && { width: "fit-content", "max-width": "100%" }) })
        .attr("data-k-field", "").overrideWith(parts.field),
      inputModifier: Modifier.css({
        flex: "1 1 auto", width: `calc(${digits}ch + 24px)`, "min-width": "0", border: "0", margin: "0", padding: "0 4px", "background-color": "transparent", appearance: "none", "align-self": "stretch",
        "border-radius": Shapes.extraSmall, "text-align": p.suffix ? "end" : "center", "font-variant-numeric": "tabular-nums", "font-weight": "600", color: "inherit",
      }).overrideWith(parts.input),
      buttonModifier: key,
    }, ({ direction }) => Icon(SIGNS[direction], { size: 18, strokeWidth: 2.25, modifier: Modifier.overrideWith(parts.icon) }), p.suffix ? () => {
      Element("span", { modifier: Modifier.css({ "white-space": "nowrap", flex: "1 0 auto" }).padding({ right: 10 }).color(colors.container || colors.content ? "inherit" : Colors.muted).overrideWith(parts.suffix), text: p.suffix });
    } : undefined);
  }, { inputId, labelId });
};
