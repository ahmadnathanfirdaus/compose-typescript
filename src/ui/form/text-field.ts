import type { Content } from "../../runtime/composer.ts";
import { rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { BasicTextArea } from "../../basic/text/basic-text-area.ts";
import { BasicTextField, type BasicTextFieldProps } from "../../basic/text/basic-text-field.ts";
import type { TextInputBehavior } from "../../basic/text/text-input.ts";
import { FieldFrame, type FieldProps } from "./field.ts";
import { bareInput, FieldBox, isDecorated, type FieldDecoration } from "./field-box.ts";

interface TextProps extends FieldProps, FieldDecoration, TextInputBehavior {
  placeholder?: string;
  /** Can be read and copied, but not changed. */
  readOnly?: boolean;
  /** Shows how much of maxLength is used. */
  showCounter?: boolean;
  /** Read aloud near the limit, e.g. (used, max) => `${max - used} characters left`. */
  counterLabel?: (used: number, max: number) => string;
  onFocus?: () => void;
  onBlur?: () => void;
}

/** Ids that connect the label, the field, and the message below it, and what the text itself needs. */
const rememberFieldParts = (p: TextProps) => {
  const messageId = rememberId("field");
  const inputId = rememberId("field");
  const labelId = rememberId("field");
  // Buttons and texts inside the label would otherwise become part of the name of the field.
  const decorated = isDecorated(p);
  return {
    messageId,
    frame: {
      ...(decorated && { inputId, labelId }),
      ...(p.showCounter && p.maxLength && { counter: { used: p.value.length, max: p.maxLength, counterLabel: p.counterLabel } }),
    },
    text: {
      value: p.value, onValueChange: p.onValueChange, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation,
      maxLength: p.maxLength, onKeyEvent: p.onKeyEvent, autofocus: p.autofocus, onFocus: p.onFocus, onBlur: p.onBlur,
      name: p.name, placeholder: p.placeholder, required: p.required, enabled: p.enabled, readOnly: p.readOnly,
      label: p.hideLabel ? p.label : undefined, invalid: Boolean(p.error),
      field: { id: decorated ? inputId : null, labelId: decorated && !p.hideLabel ? labelId : null, messageId: p.error || p.supportingText ? messageId : null },
    },
  };
};

const Framed = (p: TextProps, { messageId, frame }: Pick<ReturnType<typeof rememberFieldParts>, "messageId" | "frame">, input: Content): void => {
  FieldFrame(p, messageId, () => {
    FieldBox({ leadingIcon: p.leadingIcon, trailingIcon: p.trailingIcon, prefix: p.prefix, suffix: p.suffix, variant: p.variant, invalid: Boolean(p.error) }, input);
  }, frame);
};

export interface TextFieldProps extends TextProps, Pick<BasicTextFieldProps, "type" | "autocomplete" | "inputMode" | "onSubmit"> {}

export const TextField = (p: TextFieldProps): void => {
  const { text, ...parts } = rememberFieldParts(p);
  Framed(p, parts, () => {
    BasicTextField({ ...text, type: p.type, autocomplete: p.autocomplete, inputMode: p.inputMode, onSubmit: p.onSubmit, modifier: bareInput(p) });
  });
};

export interface TextAreaProps extends TextProps {
  rows?: number;
  /** Grows with the text instead of scrolling, starting at `rows`. */
  autoGrow?: boolean;
  /** Where growing stops and scrolling starts. */
  maxRows?: number;
}

export const TextArea = (p: TextAreaProps): void => {
  const { text, ...parts } = rememberFieldParts(p);
  const modifier = p.autoGrow ? bareInput(p) : bareInput(p).then(Modifier.css({ resize: "vertical" }));
  Framed(p, parts, () => {
    BasicTextArea({ ...text, rows: p.rows, autoGrow: p.autoGrow, maxRows: p.maxRows, verticalPadding: 20, modifier });
  });
};
