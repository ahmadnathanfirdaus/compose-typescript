import { Element, Modifier, rememberField, visuallyHidden, type Content, type Field, type ModifierChain, type WithModifier } from "../../framework.ts";
import { onlyGiven } from "../form/control-message.ts";
import { labelMark } from "../form/form-css.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { RequiredStar } from "../form/form-label.ts";
import { Colors } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography } from "../typography/typography.ts";
import { boxLook, frameLook, geometryOf, labelLook, type FieldDefaults, type FieldLook, type FieldOptions } from "./field-look.ts";

/** What stands before or after the text: an icon, an IconButton, or a unit such as "kg". */
export interface Adornments {
  /** Before the text: a unit such as "Rp", an icon, or an IconButton. It keeps the label up. */
  startAdornment?: string | Content;
  /** After the text: a unit such as "kg", an icon, or an IconButton. */
  endAdornment?: string | Content;
}
export interface FrameProps extends WithModifier, FieldLook, FieldDefaults, FieldOptions, Adornments {}

export interface FieldBox {
  /** Connects the control with its label and its message. */
  field: Field;
  /** For the element around the text and everything next to it. */
  modifier: ModifierChain;
  /** Draws what is in that element, around the control. */
  around: (control: Content) => void;
}

const adornment = (side: "start" | "end", own: string | Content, p: FrameProps): void => {
  const { variant = "outlined", colors = {}, parts = {} } = p;
  const room = p.contentPadding === undefined ? geometryOf(p).side : 0;
  let m = Modifier.css({ display: "flex", "align-items": "center", "flex-shrink": "0", "max-height": "2em", "white-space": "nowrap", [`margin-inline-${side}`]: `${room}px`, [`margin-inline-${side === "start" ? "end" : "start"}`]: "8px" })
    .color(colors.icon ?? (colors.container ? "inherit" : Colors.actionActive));
  // On the line of the text, which is not in the middle there.
  if (variant === "filled" && side === "start" && !p.hiddenLabel) m = m.css({ "margin-top": "16px" });
  Element("span", { modifier: m.overrideWith(side === "start" ? parts.startAdornment : parts.endAdornment) }, () => {
    if (typeof own === "string") Typography(own, { variant: "body1", as: "span", color: colors.icon ?? (colors.container ? "inherit" : "textSecondary") });
    else InheritText(own);
  });
};

/**
 * Internal: what all fields have around their control: the label, the box with its line, and the message below. `isUp` keeps the label up.
 * That is also right when something stands before the text.
 */
export const FieldFrame = (p: FrameProps, enabled: boolean, isUp: boolean, box: (parts: FieldBox) => void): void => {
  const { label, required, variant = "outlined", colors = {}, parts = {}, startAdornment, endAdornment, hiddenLabel } = p;
  const field = rememberField({ label, error: p.error, supportingText: p.helperText });
  const text = () => {
    Element("span", { text: label });
    if (required) RequiredStar();
  };
  Element("div", { modifier: frameLook(p, enabled, isUp || startAdornment !== undefined).overrideWith(p.modifier) }, () => {
    const look = hiddenLabel ? visuallyHidden : labelMark().then(labelLook({ ...p, enabled }));
    Element("label", { modifier: look.overrideWith(parts.label), attrs: { for: field.id!, id: field.labelId! } }, text);
    box({
      field, modifier: boxLook(p, enabled).overrideWith(parts.field),
      around: (control) => {
        if (startAdornment !== undefined) adornment("start", startAdornment, p);
        control();
        if (endAdornment !== undefined) adornment("end", endAdornment, p);
        // Its legend is as wide as the label, and there the line has a gap.
        if (variant === "outlined") {
          Element("fieldset", { modifier: Modifier.overrideWith(parts.outline), attrs: { "data-m-outline": "", "aria-hidden": "true" } }, () => {
            Element("legend", {}, hiddenLabel ? undefined : () => Element("span", {}, text));
          });
        }
      },
    });
    FormHelperText(field.message, {
      field, invalid: field.isInvalid, enabled, contained: variant !== "standard", size: p.size, animationSpec: p.animationSpec, modifier: parts.helperText,
      colors: onlyGiven({ content: colors.helperText, error: colors.error }),
    });
  });
};
