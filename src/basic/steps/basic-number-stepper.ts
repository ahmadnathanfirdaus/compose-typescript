import { flushSync } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { BasicButton } from "../choice/button.ts";
import { fieldAttributes, givenAttributes, type Field, type FieldIds } from "../text/field-parts.ts";
import { announce } from "../text/live-region.ts";
import { TextInput, type TextElement } from "../text/text-input.ts";
import { holdToRepeat } from "./hold-to-repeat.ts";
import { accepted, hasFraction, readNumber, stepped, writeNumber, type NumberRules } from "./number-steps.ts";

/** Which way a button goes. */
export type StepDirection = "decrease" | "increase";
export interface StepButtonState {
  direction: StepDirection;
  /** false at the end of the range, and while the whole control is switched off. */
  isEnabled: boolean;
}

export interface BasicNumberStepperProps extends WithModifier, NumberRules {
  /** The number. */
  value: number;
  /** Called while typing too, as soon as the text is a number within the limits. */
  onValueChange: (value: number) => void;
  /** Name for screen readers when no label is on the screen. */
  label?: string;
  /** From rememberField(): connects the label and the message. */
  field?: Field | FieldIds;
  /** Names of the two buttons, e.g. "Fewer guests" and "More guests". */
  decreaseLabel: string;
  increaseLabel: string;
  /** For Page Up and Page Down. Ten steps by default. */
  largeStep?: number;
  /** Decides the decimal sign and the digits: "id" writes 1,5. That of the page by default. */
  locale?: string;
  /** Read instead of the number, e.g. (n) => `${n} guests`. */
  valueText?: (value: number) => string;
  /** Forms send the number under this name, always with a point. */
  name?: string;
  enabled?: boolean;
  /** Can be read and copied, but not changed. */
  readOnly?: boolean;
  invalid?: boolean;
  required?: boolean;
  inputModifier?: ModifierChain;
  buttonModifier?: (state: StepButtonState) => ModifierChain;
}

/**
 * A number with a button on either side. The number is one field that takes typing and the arrow keys, Page Up, Page Down, Home, and
 * End. Holding a button goes on, faster and faster. `button` draws what is in the two buttons, and `between` goes after the number.
 */
export const BasicNumberStepper = (p: BasicNumberStepperProps, button: (state: StepButtonState) => void, between?: () => void): void => {
  const { value, min, max, step = 1, locale = rememberLocale(), enabled = true, readOnly = false, valueText } = p;
  const input = rememberElementRef<TextElement>();
  /** What is being typed, until it is a number that counts. */
  const draft = remember(() => mutableStateOf<string | null>(null));
  const latest = rememberUpdatedState(p);

  const change = (next: number) => {
    if (next !== latest.value.value) latest.value.onValueChange(next);
  };
  /** What was typed so far, or the last number when that is none. */
  const settled = (): number => {
    const typed = draft.value === null ? null : readNumber(draft.value, locale);
    return typed === null ? latest.value.value : accepted(typed, latest.value);
  };
  const commit = () => {
    if (draft.value === null) return;
    const next = settled();
    draft.value = null;
    change(next);
  };
  const moveTo = (next: number): boolean => {
    if (!enabled || readOnly || Number.isNaN(next)) return false;
    const before = latest.value.value;
    draft.value = null;
    change(next);
    flushSync();
    return latest.value.value !== before;
  };
  const moveBy = (steps: number): boolean => moveTo(stepped(settled(), steps, latest.value));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") return commit();
    const large = (p.largeStep ?? step * 10) / step;
    const act = {
      ArrowUp: () => moveBy(e.shiftKey ? large : 1), ArrowDown: () => moveBy(e.shiftKey ? -large : -1), PageUp: () => moveBy(large), PageDown: () => moveBy(-large),
      // Without a limit they move the caret, as in any text.
      Home: min === undefined || e.shiftKey ? undefined : () => moveTo(min), End: max === undefined || e.shiftKey ? undefined : () => moveTo(max),
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };

  const StepButton = (direction: StepDirection) => {
    const isAtEnd = direction === "increase" ? max !== undefined && value >= max : min !== undefined && value <= min;
    const state: StepButtonState = { direction, isEnabled: enabled && !readOnly && !isAtEnd };
    const press = (): boolean => {
      const moved = moveBy(direction === "increase" ? 1 : -1);
      const { value: now, valueText: words } = latest.value;
      // The focus is not on the number then, so nobody would hear what it is now.
      if (moved && input.current && document.activeElement !== input.current) announce(input.current, words?.(now) ?? writeNumber(now, locale), "polite");
      return moved;
    };
    BasicButton({
      enabled: enabled && !readOnly, contentDescription: direction === "increase" ? p.increaseLabel : p.decreaseLabel,
      // The arrow keys do the same, so the Tab key only stops at the number. Off without `disabled` at the end of the range: a button that
      // is switched off while it is held would lose the end of the press.
      modifier: Modifier.attrs({ tabindex: -1, "aria-disabled": isAtEnd ? "true" : undefined }).on("mousedown", (e: MouseEvent) => e.preventDefault())
        .then(holdToRepeat(press)).then(p.buttonModifier?.(state)),
    }, () => button(state));
  };

  const text = draft.value ?? writeNumber(value, locale);
  Element("div", { modifier: Modifier.on("keydown", onKeyDown).then(p.modifier) }, () => {
    StepButton("decrease");
    TextInput({
      tag: "input", inputRef: input, modifier: Modifier.then(p.inputModifier), value: text,
      onValueChange: (typed) => {
        draft.value = typed;
        const number = readNumber(typed, locale);
        if (number !== null && accepted(number, latest.value) === number) change(number);
      },
      inputTransformation: (typed) => typed.replace(/[^\p{Nd}.,\u066B\u066C\-\u2212\s'\u2019]/gu, ""),
      attrs: givenAttributes({
        type: "text", role: "spinbutton", autocomplete: "off", disabled: !enabled, readonly: readOnly, required: p.required, "aria-label": p.label,
        // Phones have no minus on their number keyboards.
        inputmode: min !== undefined && min < 0 ? undefined : hasFraction({ step, min }) ? "decimal" : "numeric",
        "aria-valuenow": value, "aria-valuemin": min, "aria-valuemax": max, "aria-valuetext": valueText?.(value) ?? (text === String(value) ? undefined : text),
        ...fieldAttributes(p.field, p.invalid ?? (p.field !== undefined && "isInvalid" in p.field && p.field.isInvalid)),
      }) as Record<string, string>,
      on: { blur: commit },
    });
    between?.();
    StepButton("increase");
    if (p.name) Element("input", { attrs: { type: "hidden", name: p.name, value: String(value), disabled: !enabled } });
  });
};
