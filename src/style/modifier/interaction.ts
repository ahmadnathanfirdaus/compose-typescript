import type { FocusRequester } from "./focus.ts";
import type { MutableInteractionSource } from "./interaction-source.ts";
import { SemanticsModifier } from "./semantics.ts";

export interface ClickableOptions {
  enabled?: boolean;
  /** ARIA role. The default is "button". */
  role?: string;
  /** What a click does, for people using assistive technology. */
  onClickLabel?: string;
  interactionSource?: MutableInteractionSource;
}

interface ClickHandlers {
  click: () => void;
  keydown: (e: KeyboardEvent) => void;
}
/** One set per callback, so two chains with the same onClick are equal and what receives them can be skipped. */
const handlers = new WeakMap<() => void, ClickHandlers>();
const handlersOf = (onClick: () => void): ClickHandlers => {
  let own = handlers.get(onClick);
  if (!own) {
    own = {
      click: () => onClick(),
      keydown: (e) => {
        if (isActivation(e) && !e.repeat) onClick();
      },
    };
    handlers.set(onClick, own);
  }
  return own;
};

/** Enter or Space on the element itself. Keeps the page from scrolling as well. */
export const isActivation = (e: KeyboardEvent): boolean => {
  if (e.target !== e.currentTarget || e.defaultPrevented || (e.key !== "Enter" && e.key !== " ")) return false;
  e.preventDefault();
  return true;
};

/**
 * Clicks and focus. Only modifiers that are CSS and attributes, or that hand over to an object you made
 * (FocusRequester, ScrollState), are methods: methods are in every app. Gestures and other listening code are
 * functions: `Modifier.padding(8).then(draggable({ ... }))`.
 */
export class InteractionModifier extends SemanticsModifier {
  /** Clickable, and operable from the keyboard too. */
  clickable(onClick: () => void, o: ClickableOptions = {}): this {
    const m = this.interactionSource(o.interactionSource).attrs({ role: o.role ?? "button", "aria-description": o.onClickLabel });
    if (o.enabled === false) return m.attr("aria-disabled", "true");
    const { click, keydown } = handlersOf(onClick);
    return m.css({ cursor: "pointer" })
      .attr("tabindex", 0)
      .on("click", click)
      .on("keydown", keydown);
  }

  /** Can get focus. Give it a role and a label too, so people know what they landed on. */
  focusable(enabled = true) { return this.attr("tabindex", enabled ? 0 : -1); }
  focusRequester(requester: FocusRequester) { return this.attach(requester.attachment); }
  /** Reports hover, focus, and press of this element to the source, on any widget. */
  interactionSource(source?: MutableInteractionSource) { return this.attachIf(source?.attachment); }
}
