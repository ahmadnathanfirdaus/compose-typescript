import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { FieldFrame, fieldAria, type FieldProps } from "./field.ts";
import { bareInput, FieldBox, isDecorated, type FieldDecoration } from "./field-box.ts";
import { TextInput, type TextInputBehavior } from "./text-input.ts";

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

/** Ids and attributes that connect the label, the field, and the message below it. */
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
    attrs: {
      name: p.name, placeholder: p.placeholder, required: p.required, disabled: p.enabled === false, readonly: p.readOnly, ...fieldAria(p, messageId),
      ...(decorated && { id: inputId, "aria-labelledby": p.hideLabel ? null : labelId }),
    },
  };
};

export interface TextFieldProps extends TextProps {
  type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time";
  autocomplete?: string;
  /** Which on-screen keyboard phones show, e.g. "numeric" for prices. */
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url";
  onSubmit?: () => void;
}
export const TextField = (p: TextFieldProps): void => {
  const { messageId, frame, attrs } = rememberFieldParts(p);
  FieldFrame(p, messageId, () => {
    FieldBox({ leadingIcon: p.leadingIcon, trailingIcon: p.trailingIcon, prefix: p.prefix, suffix: p.suffix, variant: p.variant, invalid: Boolean(p.error) }, () => {
      TextInput({
        tag: "input", modifier: bareInput(p),
        value: p.value, onValueChange: p.onValueChange, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation,
        maxLength: p.maxLength, onKeyEvent: p.onKeyEvent, autofocus: p.autofocus,
        attrs: { ...attrs, type: p.type ?? "text", autocomplete: p.autocomplete, inputmode: p.inputMode },
        on: {
          focus: () => p.onFocus?.(),
          blur: () => p.onBlur?.(),
          keydown: (e) => {
            if (e.key !== "Enter" || !p.onSubmit) return;
            e.preventDefault();
            p.onSubmit();
          },
        },
      });
    });
  }, frame);
};

export interface TextAreaProps extends TextProps {
  rows?: number;
  /** Grows with the text instead of scrolling, starting at `rows`. */
  autoGrow?: boolean;
  /** Where growing stops and scrolling starts. */
  maxRows?: number;
}

const heightOf = (rows: number) => `calc(${rows} * 1lh + 20px)`;
const growing = ({ rows = 1, maxRows }: TextAreaProps) =>
  Modifier.css({ "field-sizing": "content", resize: "none" }).heightIn({ min: heightOf(rows), max: maxRows && heightOf(maxRows) });

export const TextArea = (p: TextAreaProps): void => {
  const { messageId, frame, attrs } = rememberFieldParts(p);
  const ref = rememberElementRef<HTMLTextAreaElement>();
  FieldFrame(p, messageId, () => {
    FieldBox({ leadingIcon: p.leadingIcon, trailingIcon: p.trailingIcon, prefix: p.prefix, suffix: p.suffix, variant: p.variant, invalid: Boolean(p.error) }, () => {
      TextInput({
        tag: "textarea", inputRef: ref, modifier: bareInput(p).then(p.autoGrow ? growing(p) : Modifier.css({ resize: "vertical" })),
        value: p.value, onValueChange: p.onValueChange, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation,
        maxLength: p.maxLength, onKeyEvent: p.onKeyEvent, autofocus: p.autofocus,
        attrs: { ...attrs, rows: p.rows ?? (p.autoGrow ? 1 : 4) },
        on: { focus: () => p.onFocus?.(), blur: () => p.onBlur?.() },
      });
    });
  }, frame);
  DisposableEffect(p.autoGrow, p.value, () => {
    const el = ref.current;
    if (!p.autoGrow || !el || globalThis.CSS?.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  });
};
