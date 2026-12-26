import type { Attachment } from "../../host/types.ts";
import { flushSync, key, type Content } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { fieldAttributes, givenAttributes, type Field, type FieldIds } from "../text/field-parts.ts";
import type { InputTransformation } from "../text/input-transformation.ts";
import { TextInput, type TextElement } from "../text/text-input.ts";

/** One place of a code. */
export interface OtpCell {
  index: number;
  /** "" while nothing is there. */
  character: string;
  /** What is typed next goes here. */
  isActive: boolean;
  /** Active and still empty, so a caret belongs here. */
  hasCaret: boolean;
  isEnabled: boolean;
  isInvalid: boolean;
}

export interface BasicOtpFieldProps extends WithModifier {
  value: string;
  onValueChange: (value: string) => void;
  /** How many characters the code has. */
  length?: number;
  /** What counts: "digits", or "letters" for digits and letters, which become capitals. Or a transformation of your own. */
  accepts?: "digits" | "letters" | InputTransformation;
  /** Every place is filled. Check the code here, so nobody has to press a button. */
  onComplete?: (value: string) => void;
  /** Places that belong together, e.g. [3, 3] for 123-456, with `separator` between them. */
  groups?: readonly number[];
  separator?: Content;
  /** Shows dots, for a PIN. */
  masked?: boolean;
  /** Name for screen readers when no label is on the screen. */
  label?: string;
  /** From rememberField(): connects the label and the message. */
  field?: Field | FieldIds;
  name?: string;
  enabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  autofocus?: boolean;
  /** "one-time-code" by default: phones offer the code from a message. */
  autocomplete?: string;
  cellModifier?: (cell: OtpCell) => ModifierChain;
}

// The field lies over the cells, see-through instead of hidden: a long press on a phone offers to paste, and codes from messages arrive.
const useOtpCss = widgetCss("otp", [
  "[data-k-otp]{position:relative;direction:ltr;isolation:isolate}",
  "[data-k-otp]>input{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;background:none;outline:none;appearance:none;" +
    // Safari on phones zooms in on smaller text.
    "font-size:max(1rem,16px);color:transparent;-webkit-text-fill-color:transparent;caret-color:transparent;text-align:start;cursor:text;forced-color-adjust:none}",
  "[data-k-otp]>input::selection{background:transparent;color:transparent}[data-k-otp]>input:disabled{cursor:not-allowed}",
  "[data-k-otp]>input:autofill{-webkit-text-fill-color:transparent;background-clip:text;-webkit-background-clip:text}",
]);

const DIGITS: InputTransformation = (text) => text.normalize("NFKC").replace(/[^0-9]/g, "");
const LETTERS: InputTransformation = (text) => text.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * A code from a message, a mail, or an app. For the browser and for screen readers it is one text field, so pasting, filling in, and
 * deleting work as anywhere. `content` draws one place, and is called once for each.
 */
export const BasicOtpField = (p: BasicOtpFieldProps, content: (cell: OtpCell) => void): void => {
  useOtpCss();
  const { value, length = 6, accepts = "digits", enabled = true, masked = false } = p;
  const clean = accepts === "digits" ? DIGITS : accepts === "letters" ? LETTERS : accepts;
  const input = rememberElementRef<TextElement>();
  /** The place that is typed in. null while the focus is elsewhere. */
  const active = remember(() => mutableStateOf<number | null>(null));
  const latest = rememberUpdatedState({ value, length, clean, onValueChange: p.onValueChange, onComplete: p.onComplete });

  const change = (next: string) => {
    const now = latest.value;
    if (next === now.value) return;
    now.onValueChange(next);
    if (next.length === now.length) now.onComplete?.(next);
  };
  /** Goes to a place. What is there gets selected, so typing replaces it. */
  const goTo = (index: number) => {
    const el = input.current;
    if (!el) return;
    const at = Math.max(0, Math.min(index, el.value.length));
    el.setSelectionRange(at, Math.min(at + 1, el.value.length));
  };
  const replaceWith = (next: string, index: number) => {
    change(next);
    flushSync();
    goTo(index);
  };

  const follow: Attachment = remember(() => ({
    name: "otpSelection", value: null,
    setup: (element) => {
      const el = element as HTMLInputElement;
      const controller = new AbortController();
      const { signal } = controller;
      const read = () => {
        if (document.activeElement !== el) { active.value = null; return; }
        const [from, to] = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
        // A caret between two characters would push the rest along.
        if (from === to && from < el.value.length) return goTo(from);
        active.value = Math.min(from, latest.value.length - 1);
      };
      document.addEventListener("selectionchange", read, { signal });
      for (const type of ["focus", "blur", "input", "keyup", "select"]) el.addEventListener(type, read, { signal });
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) goTo(el.value.length); }, { signal });
      el.addEventListener("click", (e) => {
        const cells = [...el.parentElement!.querySelectorAll("[data-k-otp-cell]")];
        const distance = (cell: Element) => { const box = cell.getBoundingClientRect(); return Math.max(box.left - e.clientX, e.clientX - box.right); };
        // A click without a place, as from a label or a screen reader.
        if (e.detail) goTo(cells.reduce((best, cell, i) => (distance(cell) < distance(cells[best]) ? i : best), 0));
      }, { signal });
      read();
      return () => controller.abort();
    },
  }));

  const onKeyDown = (e: KeyboardEvent) => {
    const el = input.current!;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const [from, to] = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
    // More than one place is selected: then these keys do what they always do.
    if (to - from > 1) return;
    const place = { ArrowLeft: from - 1, ArrowUp: from - 1, ArrowRight: from + 1, ArrowDown: from + 1, Home: 0, End: el.value.length }[e.key];
    if (place !== undefined) {
      e.preventDefault();
      goTo(place);
    } else if (e.key === "Backspace" && to > from) {
      e.preventDefault();
      replaceWith(el.value.slice(0, from) + el.value.slice(to), from - 1);
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    const text = clean(e.clipboardData?.getData("text") ?? "");
    e.preventDefault();
    if (!text || !enabled) return;
    const el = input.current!;
    // A whole code takes the place of everything, wherever the focus is.
    const from = text.length >= length ? 0 : el.selectionStart ?? 0;
    const next = (el.value.slice(0, from) + text + el.value.slice(Math.max(from + text.length, el.selectionEnd ?? 0))).slice(0, length);
    replaceWith(next, from + text.length);
  };

  const isInvalid = p.invalid ?? (p.field !== undefined && "isInvalid" in p.field && p.field.isInvalid);
  const breaks = new Set((p.groups ?? []).reduce<number[]>((ends, size) => [...ends, (ends.at(-1) ?? 0) + size], []));
  Element("div", { modifier: Modifier.attr("data-k-otp", "").then(p.modifier) }, () => {
    TextInput({
      tag: "input", inputRef: input, modifier: Modifier.attach(follow).on("paste", onPaste), value, autofocus: p.autofocus,
      // Not maxlength: browsers would cut "123-456" off before the sign in it is taken out.
      onValueChange: change, inputTransformation: (text) => clean(text).slice(0, length),
      attrs: givenAttributes({
        type: masked ? "password" : "text", inputmode: accepts === "digits" ? "numeric" : undefined, autocomplete: p.autocomplete ?? "one-time-code",
        autocapitalize: accepts === "letters" ? "characters" : "off", autocorrect: "off", spellcheck: "false", name: p.name, required: p.required, disabled: !enabled,
        "aria-label": p.label, ...fieldAttributes(p.field, isInvalid),
      }) as Record<string, string>,
      on: { keydown: onKeyDown },
    });
    for (let index = 0; index < length; index++) {
      const character = value[index] ?? "";
      const isActive = enabled && active.value === index;
      const cell: OtpCell = { index, character: character && masked ? "\u2022" : character, isActive, hasCaret: isActive && !character, isEnabled: enabled, isInvalid };
      key(index, () => {
        Element("span", { modifier: p.cellModifier?.(cell), attrs: { "aria-hidden": "true", "data-k-otp-cell": "" } }, () => content(cell));
        if (breaks.has(index + 1) && index + 1 < length && p.separator) Element("span", { attrs: { "aria-hidden": "true" } }, p.separator);
      });
    }
  });
};
