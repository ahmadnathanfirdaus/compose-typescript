import { BasicSnackbarHost, CompositionLocalProvider, Element, fadeIn, fadeOut, Modifier, scaleIn, scaleOut, type ModifierChain, type SnackbarActions, type SnackbarHostState, type SnackbarMessage, type WithModifier } from "../../framework.ts";
import { LocalAnnounced } from "../alert/local-announced.ts";
import { Button } from "../button/button.ts";
import { IconButton } from "../button/icon-button.ts";
import { CLOSE } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { screenMotion } from "../transitions/theme-motion.ts";
import { Typography } from "../typography/typography.ts";
import { SnackbarContent } from "./snackbar-content.ts";

/** The look is for the message, see SnackbarContent. */
export interface SnackbarDefaults extends Look<"container" | "content" | "border", "content" | "message" | "action"> {
  /** Where on the screen it is. "start" and "end" follow the reading direction. On phones it is as wide as the screen. Default: `{ vertical: "bottom", horizontal: "start" }` */
  anchorOrigin?: { vertical?: "top" | "bottom"; horizontal?: "start" | "center" | "end" };
}
declare module "../look/customize.ts" {
  interface MaterialComponents { snackbar: SnackbarDefaults }
}
export interface SnackbarProps extends WithModifier, SnackbarDefaults {}

const MOTION = { enter: fadeIn().plus(scaleIn({ initialScale: 0.75 })), exit: fadeOut().plus(scaleOut({ targetScale: 0.75 })), animationSpec: screenMotion };
const placeOf = ({ vertical = "bottom", horizontal = "start" }: NonNullable<SnackbarDefaults["anchorOrigin"]> = {}): ModifierChain => {
  const other = vertical === "top" ? "bottom" : "top";
  return Modifier.css({ left: "8px", right: "8px", [vertical]: "8px", [other]: "auto", "justify-items": "stretch" }).sm((at) => at.css({ left: "24px", right: "24px", [vertical]: "24px", "justify-items": horizontal }));
};
/** The layer around it lets presses through to the page. In a grid, whatever a phone shows is as wide as the screen. */
const REACHABLE = Modifier.css({ "pointer-events": "auto", display: "grid", "grid-template-columns": "minmax(0,1fr)", "min-width": "0" }).sm((at) => at.css({ display: "flex" }));

/**
 * The place where short messages appear, once in the layout. `state` decides what shows and for how long, and a ViewModel can hold it:
 *
 *   const messages = remember(() => new SnackbarHostState());
 *   Snackbar(messages, { anchorOrigin: { horizontal: "center" } });
 *   Button({ onClick: () => messages.show({ text: "Deleted", action: { label: "Undo", onClick: restore }, dismissLabel: "Close" }) }, () => Typography("Delete"));
 *
 * With content it shows something else, such as an Alert:
 *
 *   Snackbar(messages, {}, (message, { dismiss }) => Alert({ severity: "success", variant: "filled", onClose: dismiss, closeText: "Close" }, () => Typography(message.text)));
 *
 * `modifier` is for the layer at the edge of the screen, which decides where the message is.
 */
export const Snackbar = (state: SnackbarHostState, props: SnackbarProps = {}, content?: (message: SnackbarMessage, actions: SnackbarActions) => void): void => {
  const p = { ...props, ...lookFor("snackbar", props) };
  BasicSnackbarHost(state, { ...MOTION, modifier: placeOf(p.anchorOrigin).overrideWith(p.modifier) }, (message, actions) => {
    Element("div", { modifier: REACHABLE }, () => {
      CompositionLocalProvider([LocalAnnounced.provides(true)], () => (content ? content(message, actions) : usual(message, actions, p)));
    });
  });
};

const usual = ({ text, action, dismissLabel }: SnackbarMessage, { act, dismiss }: SnackbarActions, p: SnackbarDefaults): void => {
  const { shape, textStyle, contentPadding, colors, parts = {} } = p;
  SnackbarContent({
    message: text, shape, textStyle, contentPadding, colors, parts: { message: parts.message, action: parts.action }, modifier: parts.content,
    action: action || dismissLabel ? () => {
      if (action) Button({ color: "inherit", size: "small", onClick: act }, () => Typography(action.label));
      if (dismissLabel) IconButton({ color: "inherit", size: "small", contentDescription: dismissLabel, onClick: dismiss }, () => SvgIcon(CLOSE, { fontSize: "small" }));
    } : undefined,
  });
};
