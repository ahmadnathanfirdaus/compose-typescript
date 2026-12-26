import { fieldAttributes, type FieldIds } from "../../basic/text/field-parts.ts";
import { FormValue } from "../../basic/text/form-value.ts";
import { TextInput } from "../../basic/text/text-input.ts";
import type { WithModifier } from "../../foundation/element.ts";
import { rememberMounted } from "../../foundation/mounted.ts";
import type { ElementRef } from "../../host/types.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { Modifier } from "../../style/modifier.ts";
import type { CalendarButton } from "../calendar/basic-calendar.ts";
import type { DateLabels } from "../date-labels.ts";
import type { DateProblem } from "../date-limits.ts";
import { TypedText, type TypedTextOptions } from "./typed-text.ts";

/** What a field for a date and one for a time do in the same way. */
export interface PickerFieldBehavior {
  /** Sends the value with a form, as "2026-12-26" or "19:30", with and without JavaScript. */
  name?: string;
  /** Shown while the field is empty, such as an example of how to write it. */
  placeholder?: string;
  /** e.g. "bday" */
  autocomplete?: string;
  /** Which keyboard phones show. With "numeric" there are no separators, so people type 26122026 or 1930. */
  inputMode?: "text" | "numeric" | "decimal";
  /** Takes the focus when the page or the dialog around it opens. */
  autofocus?: boolean;
  /** A form cannot be sent while it is empty. */
  required?: boolean;
  /** false switches the field and its button off. */
  enabled?: boolean;
  /** Marks the field as wrong while the message is somewhere else, such as below a group of fields. */
  invalid?: boolean;
  /** What is wrong with the text that was typed, or null once it is right. Its message is in the labels. */
  onProblemChange?: (problem: DateProblem | null) => void;
}

/** What there is to draw around the text of a field, and in the picker that it opens. */
export interface PickerFieldScope<T extends string = any> {
  value: T | null;
  labels: DateLabels;
  enabled: boolean;
  /** What is wrong with the text, in the words of `problem` in the labels. Only once the field was left. */
  problem: string | null;
  /** The button that opens the picker, as options for BasicButton or for that of a design system. It is there, but hidden, for as long as there is no JavaScript. */
  button: CalendarButton;
  isOpen: boolean;
  /** Where the picker belongs. Small screens have more room at the bottom than next to a field. */
  opensFrom: "field" | "bottom";
  /** Lines the picker up with the field. Put it on the box around the text, or it is that of the button. */
  anchor: ElementRef;
  open: () => void;
  close: () => void;
  /** What a picker calls. With `isDone` it closes. */
  choose: (value: T | null, isDone?: boolean) => void;
}

export interface PickerFieldProps<T extends string, S extends PickerFieldScope<T>> extends PickerFieldBehavior, TypedTextOptions<T> {
  /** The value as people read it. */
  shown: string;
  problemText: (problem: DateProblem) => string;
  /** The browser's own field, for as long as there is no JavaScript. */
  native: { type: "date" | "time" | "datetime-local"; min?: string; max?: string; step?: number };
  /** Name of the button, with the value that is chosen. */
  openLabel: string;
  labels: DateLabels;
  scopeOf: (scope: PickerFieldScope<T>) => S;
  picker?: (field: S) => void;
}

/** Phones, also when they are held sideways. */
const smallScreen = () => `not all and ${screenFrom("sm")},(max-height:31rem)`;

class PickerOpening {
  readonly isOpen = mutableStateOf(false);
  readonly from = mutableStateOf<"field" | "bottom">("field");
  readonly button: ElementRef = { current: null };
  private box: HTMLElement | null = null;
  readonly anchor: ElementRef = ((opening: PickerOpening) => ({
    get current() { return opening.box ?? opening.button.current; },
    set current(element) { opening.box = element; },
  }))(this);

  readonly open = (): void => {
    this.from.value = globalThis.matchMedia?.(smallScreen()).matches ? "bottom" : "field";
    this.isOpen.value = true;
  };
  readonly close = (): void => { this.isOpen.value = false; };
}

interface PickerInput {
  p: PickerFieldProps<any, any>;
  typed: TypedText<any>;
  isMounted: boolean;
  isInvalid: boolean;
  open: () => void;
}
const LocalPickerInput = compositionLocalOf<PickerInput>(() => {
  throw new Error("BasicPickerInput has to be inside a BasicDateField, a BasicTimeField, or a BasicDateTimeField.");
});

/** A text that stands for a value, and what opens a picker for it. No element of its own. */
export const PickerField = <T extends string, S extends PickerFieldScope<T>>(p: PickerFieldProps<T, S>, content: (field: S) => void): void => {
  const isMounted = rememberMounted().value;
  const opening = remember(() => new PickerOpening());
  const latest = rememberUpdatedState<TypedTextOptions<T>>({
    value: p.value, onValueChange: p.onValueChange, read: p.read, problemOf: p.problemOf, onProblemChange: p.onProblemChange,
  });
  const typed = remember(() => new TypedText<T>(latest));
  const enabled = p.enabled !== false;
  const { draft } = typed;
  const problem = draft?.problem ? p.problemText(draft.problem) : null;

  const actions = remember(() => ({
    choose: (value: T | null, isDone = false) => {
      typed.clear();
      if (value !== latest.value.value) latest.value.onValueChange(value);
      if (isDone) opening.close();
    },
    open: () => {
      // Before the picker looks at the value to begin with.
      typed.commit();
      opening.open();
    },
  }));
  const field = p.scopeOf({
    value: p.value, labels: p.labels, enabled, problem, isOpen: opening.isOpen.value, opensFrom: opening.from.value, anchor: opening.anchor, close: opening.close, ...actions,
    button: {
      contentDescription: p.openLabel, enabled,
      onClick: () => {
        // The focus comes back here afterwards. Safari does not give it to a button by itself, and from the text it would
        // bring up the keyboard of a phone.
        opening.button.current?.focus({ preventScroll: true });
        actions.open();
      },
      // It does nothing without JavaScript, but keeps its place.
      modifier: Modifier.ref(opening.button).css({ visibility: isMounted ? "visible" : "hidden" }).attrs({ "aria-haspopup": "dialog", "aria-expanded": String(opening.isOpen.value) }),
    },
  });
  CompositionLocalProvider([LocalPickerInput.provides({ p, typed, isMounted, isInvalid: p.invalid === true || problem !== null, open: actions.open })], () => content(field));
  if (isMounted && enabled) FormValue(p.name, p.value);
  p.picker?.(field);
};

export interface BasicPickerInputProps extends WithModifier {
  /** From rememberField(): connects the label and the message. */
  field?: FieldIds;
  /** The name for screen readers when no label is on the screen. */
  label?: string;
  /** There is another message than that of the field itself. */
  invalid?: boolean;
}
/** The text of a BasicDateField, a BasicTimeField, or a BasicDateTimeField. Without JavaScript it is the field that the browser has for dates and times. */
export const BasicPickerInput = ({ field, label, invalid, modifier = Modifier }: BasicPickerInputProps): void => {
  const { p, typed, isMounted, isInvalid, open } = LocalPickerInput.current;
  const attributes = fieldAttributes(field, invalid ?? isInvalid);
  TextInput({
    tag: "input", modifier, autofocus: p.autofocus,
    value: isMounted ? typed.draft?.text ?? p.shown : p.value ?? "", onValueChange: typed.type,
    onKeyEvent: (e) => {
      if (e.key === "Enter") typed.commit();
      if (e.key !== "ArrowDown" || !e.altKey) return false;
      open();
      return true;
    },
    attrs: {
      ...(isMounted ? { type: "text", inputmode: p.inputMode, placeholder: p.placeholder } : { ...p.native, name: p.name }),
      autocomplete: p.autocomplete ?? "off", required: p.required, disabled: p.enabled === false, "aria-label": label, ...attributes,
    },
    on: { blur: typed.commit },
  });
};
