import { remember, rememberId, rememberUpdatedState, Modifier, Box, Icon, type Content } from "../../../framework.ts";
import { TextInput } from "../../../building-blocks/index.ts";
import type { DateProblem } from "../../../date/index.ts";
import { rememberMounted } from "../../../building-blocks/index.ts";
import { FieldBox, FieldIconButton, bareInput } from "../../form/field-box.ts";
import { FieldFrame, fieldAria, type FieldProps } from "../../form/field.ts";
import type { FieldLook, FieldVariant } from "../../form/field-look.ts";
import { FormValue } from "../calendar/date-picker.ts";
import { PickerOverlay, PickerOverlayState } from "./picker-overlay.ts";
import { TypedText, type TypedTextOptions } from "./typed-text.ts";

/** What the date field and the time field add to an ordinary one. */
export interface PickerFieldOptions extends FieldProps, FieldLook {
  /** Sends the value with a form, as "2026-12-26" or "19:30", with and without JavaScript. */
  name?: string;
  placeholder?: string;
  /** e.g. "bday" */
  autocomplete?: string;
  /** Which keyboard phones show. With "numeric" there are no separators, so people type 26122026 or 1930. */
  inputMode?: "text" | "numeric" | "decimal";
  autofocus?: boolean;
  variant?: FieldVariant;
  /** Marks the field as wrong while the message is somewhere else, such as below a group of fields. */
  invalid?: boolean;
  /** What is wrong with the text that was typed, or null once it is right. Its message is in the labels. */
  onProblemChange?: (problem: DateProblem | null) => void;
}

export interface PickerFieldProps<T extends string> extends PickerFieldOptions, TypedTextOptions<T> {
  /** The value as people read it. */
  shown: string;
  problemText: (problem: DateProblem) => string;
  /** The browser's own field, for as long as there is no JavaScript. */
  native: { type: "date" | "time"; min?: string; max?: string; step?: number };
  icon: string[];
  /** Name of the button, with the value that is chosen. */
  openLabel: string;
}

/** What the picker calls: the choice, and whether that was all of it. */
export type Choose<T> = (value: T | null, isDone: boolean) => void;


/** A field to type in, with a button that opens a picker. */
export const PickerField = <T extends string>(p: PickerFieldProps<T>, picker: (choose: Choose<T>, overlay: PickerOverlayState) => void): void => {
  const mounted = rememberMounted().value;
  const [messageId, inputId, labelId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  const overlay = remember(() => new PickerOverlayState());
  const latest = rememberUpdatedState<TypedTextOptions<T>>({
    value: p.value, onValueChange: p.onValueChange, read: p.read, problemOf: p.problemOf, onProblemChange: p.onProblemChange,
  });
  const typed = remember(() => new TypedText<T>(latest));
  const { draft } = typed;
  const error = p.error || (draft?.problem ? p.problemText(draft.problem) : null);
  // Large text must not make the field wider than its place.
  const field = { ...p, error, modifier: Modifier.widthIn({ min: 0 }) };
  const look: FieldLook = { shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding, colors: p.colors, parts: p.parts };
  const invalid = Boolean(error) || p.invalid === true;
  const enabled = p.enabled !== false;

  const choose = remember((): Choose<T> => (value, isDone) => {
    typed.clear();
    if (value !== latest.value.value) latest.value.onValueChange(value);
    if (isDone) overlay.close();
  });
  const openPicker = () => {
    // Before the picker looks at the value to begin with.
    typed.commit();
    overlay.open();
  };
  const button: Content = () => FieldIconButton({
    contentDescription: p.openLabel, enabled,
    onClick: () => {
      // The focus comes back here afterwards. Safari does not give it to a button by itself, and from the text it would
      // bring up the keyboard of a phone.
      overlay.button.current?.focus({ preventScroll: true });
      openPicker();
    },
    // It does nothing without JavaScript, but keeps its place.
    modifier: Modifier.ref(overlay.button).css({ visibility: mounted ? "visible" : "hidden" })
      .attrs({ "aria-haspopup": "dialog", "aria-expanded": String(overlay.isOpen.value) }),
  }, () => Icon(p.icon));

  Box({ modifier: Modifier.fillMaxWidth().overrideWith(p.modifier) }, () => {
    FieldFrame(field, messageId, () => {
      FieldBox({ invalid, enabled, variant: p.variant, trailingIcon: button, look }, () => {
        TextInput({
          tag: "input", modifier: bareInput({ trailingIcon: button }).overrideWith(p.parts?.input), autofocus: p.autofocus,
          value: mounted ? draft?.text ?? p.shown : p.value ?? "", onValueChange: typed.type,
          onKeyEvent: (e) => {
            if (e.key === "Enter") typed.commit();
            if (e.key !== "ArrowDown" || !e.altKey) return false;
            openPicker();
            return true;
          },
          attrs: {
            ...(mounted ? { type: "text", inputmode: p.inputMode, placeholder: p.placeholder } : { ...p.native, name: p.name }),
            id: inputId, autocomplete: p.autocomplete ?? "off", required: p.required, disabled: !enabled,
            ...fieldAria(field, messageId), "aria-invalid": invalid ? "true" : null, "aria-labelledby": p.hideLabel ? null : labelId,
          },
          on: { blur: typed.commit },
        });
      });
    }, { inputId, labelId });
    if (mounted && enabled) FormValue(p.name, p.value);
    PickerOverlay({ state: overlay, label: p.label }, () => picker(choose, overlay));
  });
};
