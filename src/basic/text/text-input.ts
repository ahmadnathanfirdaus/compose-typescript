import type { AttributesOf } from "../../html/attributes.ts";
import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { isComposingKey } from "./composition-key.ts";
import type { InputTransformation } from "./input-transformation.ts";
import { applyEdit, type Edit } from "./text-edit.ts";
import type { TransformedText, VisualTransformation } from "./visual-transformation.ts";

export type TextElement = HTMLInputElement | HTMLTextAreaElement;

/** What every field you can type in shares: TextField, TextArea, Autocomplete, and SearchBar. */
export interface TextInputBehavior {
  /** The text in the field. */
  value: string;
  /** Gets the new text after every change. */
  onValueChange: (value: string) => void;
  /** Changes how the value looks, while the value stays as it is. */
  visualTransformation?: VisualTransformation;
  /** Changes what is typed before onValueChange, e.g. digitsOnly. */
  inputTransformation?: InputTransformation;
  /** Return true when the key was handled. Not called for keys of an input method. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
  /** Counts the characters of the value. */
  maxLength?: number;
  /** Takes the focus when it appears, or when the dialog around it opens. At most one per page or dialog. */
  autofocus?: boolean;
}

export interface TextInputProps extends TextInputBehavior {
  tag: "input" | "textarea";
  modifier: ModifierChain;
  attrs: AttributesOf<"input"> & AttributesOf<"textarea">;
  on?: { focus?: (e: FocusEvent) => void; blur?: (e: FocusEvent) => void; click?: (e: MouseEvent) => void; keydown?: (e: KeyboardEvent) => void };
  inputRef?: ElementRef<any>;
}

/** Browsers refuse to tell where the caret is in the other types. */
const HAS_CARET = new Set(["text", "search", "tel", "url", "password", "textarea"]);
const caretOf = (el: TextElement): number | null => (HAS_CARET.has(el.type) ? el.selectionStart : null);
/** These keyboards have no words to compose, while Android calls everything typed on them a composition. */
const PLAIN_KEYBOARDS = new Set(["numeric", "decimal", "tel"]);

type Latest = TextInputProps & { shown: TransformedText | null };

class TextEditor {
  /** What an input method is working on. The page must not touch the field until it is done. */
  readonly composing = mutableStateOf<string | null>(null);

  constructor(private readonly latest: State<Latest>) {}

  readonly events = {
    compositionstart: (e: Event) => {
      if (!PLAIN_KEYBOARDS.has(this.latest.value.attrs.inputmode ?? "")) this.composing.value = (e.currentTarget as TextElement).value;
    },
    compositionend: (e: Event) => {
      if (this.composing.value === null) return;
      this.composing.value = null;
      this.edit(e.currentTarget as TextElement);
    },
    input: (e: Event) => {
      const el = e.currentTarget as TextElement;
      if (this.composing.value === null) return this.edit(el, (e as InputEvent).inputType);
      this.composing.value = el.value;
      const { visualTransformation, inputTransformation, onValueChange } = this.latest.value;
      if (!visualTransformation && !inputTransformation) onValueChange(el.value);
    },
    keydown: (e: KeyboardEvent) => {
      if (isComposingKey(e)) return;
      const { onKeyEvent, on } = this.latest.value;
      if (onKeyEvent?.(e)) e.preventDefault();
      else on?.keydown?.(e);
    },
  };

  private edit(el: TextElement, inputType?: string): void {
    const typed = el.value;
    const caret = caretOf(el);
    const next = this.read(typed, caret, inputType);
    this.latest.value.onValueChange(next.value);
    flushSync();
    // The app may have changed or refused the text. Setting it moves the caret to the end, so that is put back too.
    const { value, shown } = this.latest.value;
    const now = shown?.text ?? value;
    if (el.value !== now) el.value = now;
    else if (typed === now && next.value === value) return;
    if (caret === null || document.activeElement !== el) return;
    const inValue = value === next.value ? next.caret : next.caret - (next.value.length - value.length);
    const at = Math.max(0, Math.min(value.length, inValue));
    const place = shown ? shown.offsetMapping.originalToTransformed(at) : at;
    el.setSelectionRange(place, place);
  }

  private read(typed: string, caret: number | null, inputType?: string): Edit {
    const { value, shown, visualTransformation, inputTransformation, maxLength } = this.latest.value;
    const at = caret ?? typed.length;
    const edit = shown && visualTransformation ? applyEdit({ value, shown, typed, caret: at, inputType }, visualTransformation) : { value: typed, caret: at };
    // Without a transformation the browser counts.
    if (shown && maxLength) edit.value = edit.value.slice(0, maxLength);
    if (!inputTransformation) return edit;
    return { value: inputTransformation(edit.value), caret: inputTransformation(edit.value.slice(0, edit.caret)).length };
  }
}

/** The field itself, without a label or border. */
export const TextInput = (p: TextInputProps): void => {
  const own = rememberElementRef<TextElement>();
  const ref: ElementRef<TextElement> = p.inputRef ?? own;
  const transformation = p.visualTransformation?.isPassword ? undefined : p.visualTransformation;
  const shown = transformation ? transformation.filter(p.value) : null;
  const latest = rememberUpdatedState<Latest>({ ...p, visualTransformation: transformation, shown });
  const editor = remember(() => new TextEditor(latest));
  const type = p.visualTransformation?.isPassword ? "password" : p.attrs.type;

  Element(p.tag, {
    ref, modifier: p.modifier,
    value: editor.composing.value ?? shown?.text ?? p.value,
    attrs: { ...p.attrs, ...(p.tag === "input" && { type }), maxlength: shown ? null : p.maxLength, autofocus: p.autofocus },
    on: { ...p.on, ...editor.events },
  });

  DisposableEffect(ref, () => {
    // Someone may have started somewhere else while the page was loading.
    if (p.autofocus && (!document.activeElement || document.activeElement === document.body || document.activeElement.closest("dialog"))) ref.current?.focus();
  });
  // Browsers move the caret to the start when dots become characters.
  const before = remember(() => ({ type }));
  DisposableEffect(type, () => {
    const el = ref.current;
    if (before.type !== type && el && document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length);
    before.type = type;
  });
};
