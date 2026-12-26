import type { ElementRef } from "../../host/types.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import type { MutableState } from "../../runtime/state.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { FOCUS_COLOR } from "../../style/focus-color.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import type { TextElement } from "./text-input.ts";

/** What a decoration can follow. The value is not in here, because it belongs to whoever draws the field. */
export interface TextFieldState {
  isFocused: boolean;
  isEnabled: boolean;
  isInvalid: boolean;
}

/**
 * Inside a decoration the browser's own box around the text goes away, and the focus shows around the whole decoration.
 * Both are in the lowest layer, so every modifier wins over them. Without :has() the text keeps the focus ring.
 */
const useDecorationCss = widgetCss("text-decoration", [
  "[data-k-decoration]{cursor:text}",
  "[data-k-decorated]{width:100%;min-width:0;flex:1 9999 auto;margin:0;padding:0;border:0;background:none;appearance:none}",
  "[data-k-decorated]::-webkit-search-cancel-button{display:none}",
  "@supports selector(:has(*)){[data-k-decorated]:focus-visible{outline:none}" +
  `[data-k-decoration]:has([data-k-decorated]:focus-visible){outline:2px solid ${FOCUS_COLOR};outline-offset:2px}}`,
]);

const APART = "dialog,[popover]";
const CONTROLS = `a[href],button,input,select,textarea,label,summary,[contenteditable],[tabindex],[role=option],${APART}`;
/** Pressing these has an effect of its own: a caret, a list that opens, a link that is dragged. */
const PRESSABLE = `input,select,textarea,a[href],[contenteditable],${APART}`;

/** Leaves the focus, and the keyboard of a phone, where they are while a button or an icon is pressed. */
const onMouseDown = (e: MouseEvent) => {
  if (!(e.target as HTMLElement).closest(PRESSABLE)) e.preventDefault();
};

/** Safari would select the whole text, and others put the caret where it was last. */
const goToEnd = (input: TextElement) => {
  if (document.activeElement === input) return;
  input.focus();
  // Only types with a caret tell where it is.
  if (input.selectionStart !== null) input.setSelectionRange(input.value.length, input.value.length);
};

const onClick = (e: MouseEvent, input: TextElement | null) => {
  const box = e.currentTarget as HTMLElement;
  const control = (e.target as HTMLElement).closest(CONTROLS);
  if (!input || e.defaultPrevented) return;
  // By now a button may be gone already, such as one that clears the text.
  const isInside = control && control !== box && (box.contains(control) || !control.isConnected);
  if (!isInside) return goToEnd(input);
  flushSync();
  const { activeElement } = document;
  if (!control.isConnected && (!activeElement || activeElement === document.body)) input.focus();
};

export interface DecorationProps {
  modifier?: ModifierChain;
  input: ElementRef<TextElement>;
  focused: MutableState<boolean>;
  isEnabled: boolean;
  isInvalid: boolean;
}

/** The box around a text and everything drawn next to it. A click anywhere in it goes to the text. */
export const Decoration = (p: DecorationProps, content: (state: TextFieldState) => void): void => {
  useDecorationCss();
  const isFocused = p.focused.value;
  const state = remember(isFocused, p.isEnabled, p.isInvalid, (): TextFieldState => ({ isFocused, isEnabled: p.isEnabled, isInvalid: p.isInvalid }));
  Element("div", {
    modifier: p.modifier, attrs: { "data-k-decoration": "" },
    on: { mousedown: onMouseDown, click: (e) => onClick(e, p.input.current) },
  }, () => content(state));
  DisposableEffect(p.focused, () => {
    // Someone may have gone to the field while the page was loading.
    if (p.input.current && document.activeElement === p.input.current) p.focused.value = true;
  });
};

/** What the text inside a decoration is found by. */
export const DECORATED = { "data-k-decorated": "" };
export type DecorationBox<S = TextFieldState> = (field: Content, state: S) => void;
