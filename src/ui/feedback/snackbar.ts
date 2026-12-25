import { AnimatedVisibility } from "./animated-visibility.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef } from "../../runtime/remember.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Button, IconButton } from "../button/button.ts";
import { announce, prepareLiveRegion } from "../gesture/drag/live-region.ts";
import { Row } from "../layout/flex.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import type { SnackbarHostState } from "./snackbar-host-state.ts";

export { SnackbarHostState, type SnackbarMessage } from "./snackbar-host-state.ts";

const CROSS = "M6 6l12 12M18 6L6 18";
/** Long enough for the dialog that caused the message to close. */
const AFTER_DIALOG = 150;

const openDialog = (): Element | undefined => [...document.querySelectorAll("dialog[open]:not([inert])")].at(-1);

/** Everything outside an open dialog is silent, also after the dialog has closed. So these words are said separately. */
const sayPastDialog = (layer: Element, text: string): (() => void) | undefined => {
  const dialog = openDialog();
  if (!dialog || dialog.contains(layer)) return;
  const timer = setTimeout(() => announce(openDialog() ?? document.body, text, "polite"), AFTER_DIALOG);
  return () => clearTimeout(timer);
};

export const SnackbarHost = (state: SnackbarHostState, p: WithModifier = {}): void => {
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
      ref: layer,
      // Scaffold sets the variable to the height of its bottom bar and floating button, so the message sits above them.
      modifier: Modifier.position("fixed", { top: "auto", bottom: "calc(var(--k-floating-inset, 0px) + 20px)", left: 20, right: 20 }).zIndex(50)
        .css({ width: "auto", border: "0", padding: "0", margin: "0", background: "none", color: "inherit", overflow: "visible" })
        .css({ "justify-items": "center", "pointer-events": "none" }).then(p.modifier),
      attrs: { popover: "manual" },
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
      AnimatedVisibility(visible, () => key(before.count, () => SnackbarContent(state)), { modifier: Modifier.css({ display: "grid", "justify-items": "center" }) });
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

const SnackbarContent = (state: SnackbarHostState): void => {
  const message = state.current.value;
  if (!message) return;
  const { action, dismissLabel } = message;
  Row({
    modifier: Modifier.css({ "pointer-events": "auto" }).background(Colors.secondary).color(Colors.onSecondary)
      .borderRadius(8).padding({ horizontal: 16, vertical: 10 }).shadow("0 8px 24px rgb(0 0 0 / 0.2)").border(1, "transparent"),
    verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.spacedBy(12),
  }, () => {
    Text(message.text);
    if (action) {
      Button({
        variant: "text",
        onClick: () => { state.dismiss(); action.onClick(); },
        modifier: Modifier.color("inherit").css({ "text-decoration": "underline" }).then(onDark),
      }, () => Text(action.label));
    }
    if (dismissLabel) {
      IconButton({ contentDescription: dismissLabel, size: 32, onClick: () => state.dismiss(), modifier: Modifier.margin({ right: -8 }).then(onDark) }, () => Icon(CROSS, { size: 18 }));
    }
  });
};
/** The usual hover color belongs to a light surface, and the focus ring would not show here. */
const onDark = Modifier.hover((m) => m.background("color-mix(in srgb, currentColor 14%, transparent)")).focus((m) => m.css({ "outline-color": "currentColor", "outline-offset": "-3px" }));
