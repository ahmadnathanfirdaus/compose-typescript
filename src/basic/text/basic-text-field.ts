import type { ElementRef } from "../../host/types.ts";
import { remember, rememberElementRef } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { TextStyle } from "../../style/text-style.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { DECORATED, Decoration, type DecorationBox } from "./decoration.ts";
import { fieldAttributes, givenAttributes, type Field, type FieldIds } from "./field-parts.ts";
import { styleCss } from "./text-css.ts";
import { TextInput, type TextElement, type TextInputBehavior, type TextInputProps } from "./text-input.ts";

/** What BasicTextField, BasicTextArea, and BasicSecureTextField share. */
export interface BasicFieldProps extends WithModifier, TextInputBehavior {
  /** From rememberField(): connects the label and the message. */
  field?: Field | FieldIds;
  /** The name for screen readers when no label is on the screen. */
  label?: string;
  /** Follows `field` by default. */
  invalid?: boolean;
  /** Used by autofill, and by forms that are sent without JavaScript. */
  name?: string;
  placeholder?: string;
  required?: boolean;
  enabled?: boolean;
  /** Can be read and copied, but not changed. */
  readOnly?: boolean;
  /** The text looks like its surroundings by default, not like LocalTextStyle: pass LocalTextStyle.current for that. */
  textStyle?: TextStyle;
  color?: string;
  /** Called when people come into the field. */
  onFocus?: () => void;
  /** Called when they leave it. */
  onBlur?: () => void;
  /** For the text itself. With a decorationBox, `modifier` belongs to the box around it. */
  inputModifier?: ModifierChain;
}

interface Drawing {
  tag: TextInputProps["tag"];
  attrs: TextInputProps["attrs"];
  onKeyDown?: (e: KeyboardEvent) => void;
  inputRef?: ElementRef<TextElement>;
}

/** The text with or without a decoration, the same for one line and for many. */
export const BasicTextInput = (p: BasicFieldProps, { tag, attrs, onKeyDown, inputRef }: Drawing, decorationBox?: DecorationBox): void => {
  const own = rememberElementRef<TextElement>();
  const input = inputRef ?? own;
  const focused = remember(() => mutableStateOf(false));
  const isInvalid = p.invalid ?? (p.field !== undefined && "isInvalid" in p.field && p.field.isInvalid);
  const css = { ...styleCss(p.textStyle ?? {}), ...(p.color && { color: p.color }) };
  const look = Modifier.css(css).then(decorationBox ? undefined : p.modifier).then(p.inputModifier);

  const field = () => TextInput({
    tag, inputRef: input, modifier: look,
    value: p.value, onValueChange: p.onValueChange, visualTransformation: p.visualTransformation, inputTransformation: p.inputTransformation,
    maxLength: p.maxLength, onKeyEvent: p.onKeyEvent, autofocus: p.autofocus,
    attrs: givenAttributes({
      name: p.name, placeholder: p.placeholder, required: p.required, disabled: p.enabled === false, readonly: p.readOnly,
      "aria-label": p.label, ...fieldAttributes(p.field, isInvalid), ...(decorationBox && DECORATED), ...attrs,
    }),
    on: {
      focus: () => {
        focused.value = true;
        p.onFocus?.();
      },
      blur: () => {
        focused.value = false;
        p.onBlur?.();
      },
      ...(onKeyDown && { keydown: onKeyDown }),
    },
  });
  if (!decorationBox) return field();
  Decoration({ modifier: p.modifier, input, focused, isEnabled: p.enabled !== false, isInvalid }, (state) => decorationBox(field, state));
};

export interface BasicTextFieldProps extends BasicFieldProps {
  /** The type of the `<input>`. Phones show a keyboard that fits. Default: "text" */
  type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time";
  /** What browsers and password managers may fill in, e.g. "email" or "new-password". */
  autocomplete?: string;
  /** Which on-screen keyboard phones show, e.g. "numeric" for prices. */
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url";
  /** What the Enter key of that keyboard says. */
  enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send";
  /** Called on Enter, but not when Enter accepts a word of an input method. */
  onSubmit?: () => void;
  /** Draws what is around the text. Call `field` where the text belongs. */
  decorationBox?: DecorationBox;
}

/**
 * One <input> without a look of its own. With a `decorationBox` you draw everything around the text, and a click
 * anywhere in it goes to the text:
 *
 *   BasicTextField({
 *     label: "Search", value: query.value, onValueChange: (text) => (query.value = text),
 *     decorationBox: (field) => Row(() => { Icon(LENS); field(); }),
 *   });
 */
export const BasicTextField = (p: BasicTextFieldProps): void => {
  const { onSubmit } = p;
  BasicTextInput(p, {
    tag: "input",
    attrs: { type: p.type ?? "text", autocomplete: p.autocomplete, inputmode: p.inputMode, enterkeyhint: p.enterKeyHint },
    onKeyDown: onSubmit && ((e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      onSubmit();
    }),
  }, p.decorationBox);
};
