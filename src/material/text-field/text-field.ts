import { BasicTextArea, BasicTextField, Modifier, type BasicTextFieldProps, type TextInputBehavior } from "../../framework.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor } from "../look/customize.ts";
import { FieldFrame, type FrameProps } from "./field-frame.ts";
import { geometryOf, inputPadding, type FieldDefaults, type FieldLook } from "./field-look.ts";
import { dense } from "../theme/theme.ts";

export interface TextFieldDefaults extends FieldLook, FieldDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { textField: TextFieldDefaults }
}
export interface TextFieldProps extends FrameProps, TextInputBehavior, Pick<BasicTextFieldProps, "type" | "autocomplete" | "inputMode" | "enterKeyHint" | "onSubmit" | "onFocus" | "onBlur"> {
  /** Shows once the label has moved up. */
  placeholder?: string;
  /** Can be read and copied, but not changed. */
  readOnly?: boolean;
  /** Used by autofill and by forms that are sent without JavaScript. */
  name?: string;
  /** Keeps the label up, also while the field is empty. */
  shrink?: boolean;
  /** Several lines. Enter begins a new one, so there is no `onSubmit`. */
  multiline?: boolean;
  /** With `multiline`: how many lines it has at least. Default: 1 */
  rows?: number;
  /** With `multiline`: where growing stops and scrolling starts. */
  maxRows?: number;
  /** With `multiline`: false keeps it at `rows`, and longer texts scroll. Default: true */
  autoGrow?: boolean;
}

/**
 * A text that people type. The label lies in the field, and moves up when there is something to read:
 *
 *   TextField({ label: "Email", type: "email", ...form.field("email") });
 *   TextField({ label: "Weight", value, onValueChange, endAdornment: "kg", variant: "filled" });
 *
 * To choose from a list, take a Select or an Autocomplete, which look the same.
 */
export const TextField = (props: TextFieldProps): void => {
  const p: TextFieldProps = { ...props, ...lookFor("textField", props) };
  const { parts = {}, multiline = false, rows, maxRows, autoGrow = true, placeholder, startAdornment, endAdornment } = p;
  const enabled = isEnabledHere(p.enabled);
  const ends = { hasStart: startAdornment !== undefined, hasEnd: endAdornment !== undefined };
  // A growing <textarea> would be as narrow as its text.
  const usual = multiline && !p.fullWidth ? Modifier.width(160 + 2 * geometryOf(p).side) : Modifier;
  FieldFrame({ ...p, modifier: usual.overrideWith(p.modifier) }, enabled, p.shrink === true, ({ field, modifier, around }) => {
    const input = Modifier.css({ ...inputPadding(p, ends), "background-color": "transparent", height: "auto" });
    const shared = {
      value: p.value, onValueChange: p.onValueChange, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation, onKeyEvent: p.onKeyEvent, maxLength: p.maxLength,
      autofocus: p.autofocus, onFocus: p.onFocus, onBlur: p.onBlur, name: p.name, required: p.required, enabled, readOnly: p.readOnly, field, modifier,
      // This is how CSS finds out that the field is empty.
      placeholder: placeholder || " ", decorationBox: around,
    };
    if (multiline) {
      const { top, bottom, steps } = geometryOf(p);
      BasicTextArea({
        ...shared, rows: rows ?? 1, maxRows, autoGrow, verticalPadding: p.contentPadding === undefined ? dense(top + bottom, 2 * steps) : undefined,
        inputModifier: input.css({ resize: "none", display: "block" }).overrideWith(parts.input),
      });
    } else {
      BasicTextField({
        ...shared, type: p.type, autocomplete: p.autocomplete, inputMode: p.inputMode, enterKeyHint: p.enterKeyHint, onSubmit: p.onSubmit,
        inputModifier: input.css({ "min-height": "1.4375em", "box-sizing": "content-box" }).overrideWith(parts.input),
      });
    }
  });
};
