import { AnimatedVisibility } from "../../animation/animated-visibility.ts";
import type { EnterTransition, ExitTransition } from "../../animation/enter-exit.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import type { OverlaySpec } from "../overlay/presence.ts";
import { announce, prepareLiveRegion } from "../text/live-region.ts";
import type { SnackbarHostState, SnackbarMessage } from "./snackbar-host-state.ts";

/** Long enough for the dialog that caused the message to close. */
const AFTER_DIALOG = 150;

const openDialog = (): globalThis.Element | undefined => [...document.querySelectorAll("dialog[open]:not([inert])")].at(-1);

/** Everything outside an open dialog is silent, also after the dialog has closed. So these words are said separately. */
const sayPastDialog = (layer: globalThis.Element, text: string): (() => void) | undefined => {
  const dialog = openDialog();
  if (!dialog || dialog.contains(layer)) return;
  const timer = setTimeout(() => announce(openDialog() ?? document.body, text, "polite"), AFTER_DIALOG);
  return () => clearTimeout(timer);
};

// The layer lets presses through to the page, and is above everything: browsers give popovers a box of their own, which has to go.
const LAYER = Modifier.position("fixed", { top: "auto", bottom: 0, left: 0, right: 0 }).zIndex(50)
  .css({ width: "auto", border: "0", padding: "0", margin: "0", background: "none", color: "inherit", overflow: "visible" })
  .css({ "justify-items": "center", "pointer-events": "none" });
const PLACE = Modifier.css({ display: "grid", "justify-items": "inherit" });

export interface BasicSnackbarHostProps extends WithModifier {
  /** How a message comes in and leaves. A short fade from slightly below by default. */
  enter?: EnterTransition;
  exit?: ExitTransition;
  /** For transitions that do not bring one. */
  animationSpec?: OverlaySpec;
}
export interface SnackbarActions {
  /** For the button of `message.action`: takes the message away and does what the button says. */
  act: () => void;
  /** For the button with `message.dismissLabel`. */
  dismiss: () => void;
}

/**
 * The place where messages appear, without a look. Once in the layout. It announces them, puts them above open dialogs, keeps one while
 * somebody is reading it or using its buttons, and gives the focus back afterwards.
 *
 * `modifier` is for the layer at the bottom of the screen: change `bottom`, `left`, and `right`, and put messages at a side with
 * `justify-items`. The layer lets presses through, so what `content` draws needs the CSS `pointer-events: auto`.
 */
export const BasicSnackbarHost = (state: SnackbarHostState, p: BasicSnackbarHostProps, content: (message: SnackbarMessage, actions: SnackbarActions) => void): void => {
  const layer = rememberElementRef();
  /** What had the focus before a button of the message. */
  const before = remember(() => ({ element: null as HTMLElement | null, count: 0, message: null as object | null }));
  const visible = state.visible.value;
  const message = state.current.value;
  if (before.message !== message) {
    before.message = message;
    before.count++;
  }

  // The container always exists, because screen readers only announce changes inside role=status.
  Element("div", { attrs: { role: "status", "aria-live": "polite" } }, () => {
    Element("div", {
      ref: layer, modifier: LAYER.then(p.modifier), attrs: { popover: "manual" },
      on: {
        pointerenter: () => state.pause(),
        pointerleave: () => state.resume(),
        focusin: (e) => {
          state.pause();
          const from = e.relatedTarget as HTMLElement | null;
          if (!e.currentTarget.contains(from)) before.element = from;
        },
        focusout: (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) state.resume(); },
      },
    }, () => {
      const { enter, exit, animationSpec: spec } = p;
      AnimatedVisibility(visible, () => key(before.count, () => {
        const shown = state.current.value;
        if (shown) content(shown, { act: () => { state.dismiss(); shown.action?.onClick(); }, dismiss: () => state.dismiss() });
      }), {
        // The layer is always there, except while the page is exported, when no message shows.
        enter, exit, animationSpec: typeof spec === "function" ? (layer.current ? spec(layer.current) : undefined) : spec, modifier: PLACE,
      });
    });
  });
  DisposableEffect(true, () => { prepareLiveRegion(document.body); });
  // Showing it again moves it above a dialog that was opened in the meantime.
  DisposableEffect(visible ? message : null, () => {
    const element = layer.current!;
    if (!visible || !message) {
      // Its buttons are on their way out, and the focus with them.
      if (element.contains(document.activeElement)) (before.element?.isConnected ? before.element : document.querySelector("main"))?.focus({ preventScroll: true });
      return;
    }
    element.hidePopover?.();
    element.showPopover?.();
    return sayPastDialog(element, message.text);
  });
};
