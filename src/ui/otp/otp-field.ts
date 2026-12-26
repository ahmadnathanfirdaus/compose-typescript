import { BasicOtpField, Element, Modifier, rememberId, widgetCss, type BasicOtpFieldProps, type OtpCell } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { FieldFrame, type FieldProps } from "../form/field.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";

/** `container`, `content`, and `border` belong to every place, and `icon` is the sign between two groups. */
export interface OtpFieldLook extends Look<"container" | "content" | "border" | "error" | "label" | "message" | "icon", "field" | "cell" | "separator" | "label" | "message"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { otpField: OtpFieldLook }
}

export interface OtpFieldProps extends FieldProps, OtpFieldLook,
  Pick<BasicOtpFieldProps, "value" | "onValueChange" | "length" | "accepts" | "onComplete" | "groups" | "separator" | "masked" | "autofocus" | "autocomplete"> {}

const useCaretCss = widgetCss("otp-caret", [
  "@keyframes k-caret{50%{opacity:0}}@media (prefers-reduced-motion:no-preference){[data-k-otp-caret]{animation:k-caret 1.1s step-end infinite}}",
  // The place with the focus shows it. The field itself lies over all of them.
  // Without colors, a thick line tells that something is wrong.
  "@media (forced-colors:active){[data-k-otp]:has(>[aria-invalid=true]) [data-k-otp-cell]{border-width:3px!important}}",
  "[data-k-otp-active]{outline:2px solid var(--k-ring,CanvasText);outline-offset:1px}",
]);

/**
 * A code of a few digits, such as one from a message. Paste it as a whole, or let the phone fill it in. Check it in `onComplete`, and
 * offer a way to get a new one next to it.
 */
export const OtpField = (props: OtpFieldProps): void => {
  const p = { ...props, ...lookFor("otpField", props) };
  const { colors = {}, parts = {}, enabled } = p;
  const [messageId, inputId, labelId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  useCaretCss();
  const isInvalid = Boolean(p.error);
  const own = lookModifier({ shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding });
  const cell = ({ isActive }: OtpCell) => sunken(colors.container, Shapes.small).border(1, isInvalid ? colors.error ?? Colors.error : colors.border ?? Colors.controlOutline)
    .color(colors.content ?? Colors.onSurface).css(textCss({ style: Typography.title }))
    .css({ "box-sizing": "border-box", display: "grid", "place-items": "center", flex: "0 1 auto", width: Sizes.control, "min-width": "0", height: `max(${Sizes.control} + 6px, 1.8em)`, "line-height": "1", "font-variant-numeric": "tabular-nums", "font-weight": "650" })
    .then(isInvalid ? Modifier.css({ "box-shadow": `inset 0 0 0 1px ${colors.error ?? Colors.error}` }) : enabled === false ? Modifier.shadow("none") : undefined)
    .attrs({ "data-k-otp-active": isActive ? "" : undefined }).overrideWith(own).overrideWith(parts.cell);

  FieldFrame(p, messageId, () => {
    BasicOtpField({
      value: p.value, onValueChange: p.onValueChange, length: p.length, accepts: p.accepts, onComplete: p.onComplete, groups: p.groups, masked: p.masked, autofocus: p.autofocus,
      autocomplete: p.autocomplete, name: p.name, required: p.required, enabled, invalid: isInvalid, label: p.hideLabel ? p.label : undefined,
      field: { id: inputId, labelId: p.hideLabel ? null : labelId, messageId: p.error || p.supportingText ? messageId : null },
      modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "6px", width: "fit-content", "max-width": "100%" }).overrideWith(parts.field),
      separator: () => Element("span", { modifier: Modifier.css({ display: "block" }).padding({ horizontal: 2 }).color(colors.icon ?? Colors.muted).overrideWith(parts.separator) },
        p.separator ?? (() => Element("span", { modifier: Modifier.css({ display: "block", width: "8px", height: "0", "border-top": "2px solid currentColor", "border-radius": "1px" }) }))),
      cellModifier: cell,
    }, ({ character, hasCaret }) => {
      if (hasCaret) Element("span", { modifier: Modifier.css({ width: "0", height: "1.2em", "border-inline-start": "2px solid currentColor" }), attrs: { "data-k-otp-caret": "" } });
      else Element("span", { modifier: p.masked ? Modifier.css({ "font-size": "1.5em" }) : undefined, text: character });
    });
  }, { inputId, labelId });
};
