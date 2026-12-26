import {
  BasicDialog, CompositionLocalProvider, Element, fadeIn, fadeOut, Modifier, remember, rememberId, scaleIn, scaleOut, slideIn, slideOut, type Content, type EnterTransition, type ExitTransition, type ModifierChain,
} from "../../framework.ts";
import type { ModalProps } from "../../building-blocks/index.ts";
import { responsive, type Responsive } from "../layout/responsive.ts";
import type { ContainerWidth } from "../layout/container.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { Shape, Widths } from "../theme/theme.ts";
import { screenMotion } from "../transitions/theme-motion.ts";
import { LocalDialog } from "./local-dialog.ts";

/** "grow" and "zoom" come from the middle, and "slide" from the bottom edge. */
export type DialogTransition = "fade" | "grow" | "zoom" | "slide";
export interface DialogDefaults extends Look<"container" | "content" | "border", "backdrop"> {
  /** The widest it gets: 444, 600, 900, 1200, or 1536px, or any CSS width. false never stops growing. Default: "sm" */
  maxWidth?: ContainerWidth | false | (string & {});
  /** As wide as `maxWidth` allows, also with little in it. */
  fullWidth?: boolean;
  /** Covers the screen. One value, or one per width of the screen: `{ xs: true, md: false }`. */
  fullScreen?: Responsive<boolean>;
  /** What scrolls when it is higher than the screen: its content, or the whole dialog over the page. Default: "paper" */
  scroll?: "paper" | "body";
  /** How it comes and goes. Default: "fade" */
  transition?: DialogTransition;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { dialog: DialogDefaults }
}
export interface DialogProps extends ModalProps, DialogDefaults {
  /** Its name for screen readers. A DialogTitle inside is the name already. */
  contentDescription?: string;
  /** "alertdialog" for a question that has to be answered. Screen readers then read its DialogContentText at once. */
  role?: "dialog" | "alertdialog";
  /** What gets the focus. The default is what has autofocus, or else the first control. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** false ignores Escape, presses outside, and the back button, e.g. while something is being saved. */
  dismissible?: boolean;
}

const fromBelow = () => ({ x: 0, y: window.innerHeight });
const TRANSITIONS: Record<DialogTransition, { enter: EnterTransition; exit: ExitTransition }> = {
  fade: { enter: fadeIn(), exit: fadeOut() },
  grow: { enter: fadeIn().plus(scaleIn({ initialScale: 0.75 })), exit: fadeOut().plus(scaleOut({ targetScale: 0.75 })) },
  zoom: { enter: scaleIn(), exit: scaleOut() },
  slide: { enter: slideIn(fromBelow), exit: slideOut(fromBelow) },
};
const SCRIM = Modifier.css({ "background-color": "rgb(0 0 0/.5)" });

const ROOM = "32px";
const ON_SCREEN = `calc(100% - 2 * ${ROOM})`;
const sizeOf = ({ maxWidth = "sm", fullWidth, fullScreen = false, scroll }: DialogDefaults): ModifierChain => {
  const widest = maxWidth === false ? ON_SCREEN : `min(${Widths[maxWidth as ContainerWidth] ?? maxWidth},${ON_SCREEN})`;
  const css = (covers: string): Record<string, string> => (covers === "true"
    ? { width: "100%", height: "100%", "max-width": "100%", "max-height": "none", margin: "0", "border-radius": "0" }
    // In a dialog that scrolls as a whole, the room below it has to scroll along.
    : { width: fullWidth ? ON_SCREEN : "auto", height: "auto", "max-width": widest, "max-height": scroll === "body" ? "none" : ON_SCREEN, margin: scroll === "body" ? ROOM : "0", "border-radius": Shape.borderRadius });
  const asText = (value: boolean | undefined) => (value === undefined ? undefined : String(value));
  return responsive(typeof fullScreen === "object" ? { xs: "false", ...Object.fromEntries(Object.entries(fullScreen).map(([screen, covers]) => [screen, asText(covers)])) } : String(fullScreen), css);
};

/**
 * A window above the page, for something short that has to be done or decided first:
 *
 *   Dialog({ open: isAsking, onDismissRequest: close }, () => {
 *     DialogTitle("Delete this file?");
 *     DialogContent(() => DialogContentText("It cannot be brought back."));
 *     DialogActions(() => {
 *       Button({ onClick: close }, () => Typography("Cancel"));
 *       Button({ onClick: remove, color: "error" }, () => Typography("Delete"));
 *     });
 *   });
 *
 * The focus moves in and back, and Escape or a press outside ask to close it.
 */
export const Dialog = (props: DialogProps, content: Content): void => {
  const p = { ...props, ...lookFor("dialog", props) };
  const { contentDescription, scroll = "paper", transition = "fade", parts = {} } = p;
  const ids = { titleId: rememberId("dialog-title"), textId: rememberId("dialog-text") };
  const isWhole = scroll === "body";
  const paper = paperModifier({ elevation: 24, square: true, colors: p.colors }).css({ position: "relative" }).then(isWhole ? undefined : Modifier.css({ display: "flex", "flex-direction": "column", "overflow-y": "auto" }))
    .then(sizeOf(p)).overrideWith(lookModifier(p)).overrideWith(p.modifier);
  /** Where the pointer went down. The end of selecting text outside of the paper is no press. */
  const press = remember(() => ({ target: null as EventTarget | null }));
  const around = Modifier.size("100%").css({ display: "grid", "grid-template-columns": "minmax(0,1fr)", "align-items": "center", "justify-items": "center", "overflow-y": "auto" })
    .on("pointerdown", (e: PointerEvent) => { press.target = e.target; })
    .on("click", (e: MouseEvent) => { if (e.target === e.currentTarget && press.target === e.target && p.dismissOnClickOutside !== false && p.dismissible !== false) p.onDismissRequest(); });
  const inside = () => CompositionLocalProvider([LocalDialog.provides(ids)], content);
  BasicDialog({
    open: p.open, onDismissRequest: p.onDismissRequest, dismissOnClickOutside: p.dismissOnClickOutside, closeOnBack: p.closeOnBack, dismissible: p.dismissible, initialFocus: p.initialFocus,
    label: contentDescription, labelledBy: contentDescription ? undefined : ids.titleId, role: p.role, describedBy: p.role === "alertdialog" ? ids.textId : undefined,
    ...TRANSITIONS[transition], scrimEnter: fadeIn(), scrimExit: fadeOut(), animationSpec: screenMotion, scrimModifier: SCRIM.overrideWith(parts.backdrop),
    panelModifier: isWhole ? around : paper,
  }, isWhole ? () => Element("div", { modifier: paper }, inside) : inside);
};
