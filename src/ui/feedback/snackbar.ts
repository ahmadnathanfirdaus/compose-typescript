import {
  AnimatedVisibility, fadeIn, fadeOut, key, mix, DisposableEffect, remember, rememberElementRef, slideInVertically, slideOutVertically, Modifier, Element, Icon,
  type WithModifier,
} from "../../framework.ts";
import { announce, prepareLiveRegion } from "../../building-blocks/index.ts";
import { Button, IconButton } from "../button/button.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { contentOn } from "../overlay/content-on.ts";
import { themeSpeed } from "../overlay/theme-speed.ts";
import { floatingLook, type FloatingColors } from "../overlay/popup-surface.ts";
import { Colors, Spacing } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import type { SnackbarHostState } from "./snackbar-host-state.ts";

export { SnackbarHostState, type SnackbarMessage } from "./snackbar-host-state.ts";

/** The look is for the message. `modifier` is for the layer it is in, which decides where on the screen it is. */
export interface SnackbarLook extends Look<FloatingColors | "action", "message" | "action" | "dismiss"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { snackbar: SnackbarLook }
}
export interface SnackbarHostProps extends WithModifier, SnackbarLook {}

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

const slightlyBelow = () => 8;
const MOTION = {
  enter: fadeIn().plus(slideInVertically(slightlyBelow)), exit: fadeOut().plus(slideOutVertically(slightlyBelow)),
};

/** The place where messages appear. Once in the layout. */
export const SnackbarHost = (state: SnackbarHostState, props: SnackbarHostProps = {}): void => {
  const p = { ...props, ...lookFor("snackbar", props) };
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
      modifier: Modifier.position("fixed", { top: "auto", bottom: "calc(var(--k-floating-inset, 0px) + 16px)", left: 16, right: 16 }).zIndex(50)
        .css({ width: "auto", border: "0", padding: "0", margin: "0", background: "none", color: "inherit", overflow: "visible" })
        .css({ "justify-items": "center", "pointer-events": "none" }).overrideWith(p.modifier),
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
      AnimatedVisibility(visible, () => key(before.count, () => SnackbarContent(state, p)), {
        // The layer is always there, except while the page is exported, when no message shows.
        ...MOTION, animationSpec: layer.current ? themeSpeed("fast")(layer.current) : undefined,
        modifier: Modifier.css({ display: "grid", "justify-items": "center" }),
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

const OVER = mix("currentColor", 14, "transparent");
const onMessage = Modifier.hover((m) => m.background(OVER)).focus((m) => m.css({ "outline-color": "currentColor", "outline-offset": "-3px" }));
const box = Modifier.css({ "pointer-events": "auto", display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: `0 ${Spacing.medium}` }).widthIn({ min: "min(280px, 100%)", max: 560 });

const BUTTONS = Modifier.css({ display: "flex", "flex-wrap": "wrap", "justify-content": "flex-end", "align-items": "center", gap: "4px", "margin-inline-start": "auto" });

const SnackbarContent = (state: SnackbarHostState, p: SnackbarLook): void => {
  const message = state.current.value;
  if (!message) return;
  const { action, dismissLabel } = message;
  const { colors = {}, parts = {}, contentPadding } = p;
  const { container = Colors.inverseSurface } = colors;
  // The buttons bring room of their own.
  const padding = contentPadding ?? { left: 18, right: action || dismissLabel ? 8 : 18, vertical: action || dismissLabel ? 6 : 12 };
  Element("div", { modifier: box.then(floatingLook({ ...p, colors: { ...colors, container }, contentPadding: padding })).overrideWith(parts.message) }, () => {
    // A text that needs several lines gets them for itself, and the buttons go below it.
    Text(message.text, { modifier: Modifier.css({ flex: "1 1 auto", "max-width": "100%" }).padding({ vertical: action || dismissLabel ? 6 : 0 }) });
    if (!action && !dismissLabel) return;
    Element("div", { modifier: BUTTONS }, () => {
      if (action) {
        Button({
          variant: "text", size: "small", colors: { content: colors.action ?? (colors.container ? contentOn(container) : Colors.inversePrimary) },
          onClick: () => { state.dismiss(); action.onClick(); }, modifier: onMessage.overrideWith(parts.action),
        }, () => Text(action.label));
      }
      if (dismissLabel) {
        IconButton({ contentDescription: dismissLabel, size: "small", onClick: () => state.dismiss(), modifier: onMessage.overrideWith(parts.dismiss) }, () => Icon(CROSS, { size: 18 }));
      }
    });
  });
};
