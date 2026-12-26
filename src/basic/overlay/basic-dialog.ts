import type { EnterTransition, ExitTransition } from "../../animation/enter-exit.ts";
import type { Content } from "../../runtime/composer.ts";
import { Alignment, type AlignValue } from "../../style/arrangement.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { ModalProps } from "./modal-controller.ts";
import { ModalSurface } from "./modal-surface.ts";
import { plainPanel, usePlainCss } from "./plain.ts";
import type { OverlaySpec } from "./presence.ts";
import { scrollStop } from "./scroll-stop.ts";

export interface BasicDialogProps extends ModalProps {
  /** Name for screen readers. Leave it out when a title inside is the name: see `labelledBy`. */
  label?: string;
  /** The id of the title inside. */
  labelledBy?: string;
  /** The id of the text that says what this is about. */
  describedBy?: string;
  /** "alertdialog" for a question that has to be answered. */
  role?: "dialog" | "alertdialog";
  /**
   * false leaves the page usable: no scrim, the page scrolls, and a press outside only closes it with
   * dismissOnClickOutside: true.
   */
  modal?: boolean;
  /** Where the panel is on the screen. For another place on wide screens: panelModifier with md((m) => m.align(Alignment.Center)). */
  contentAlignment?: AlignValue;
  /** For the panel, the box around the content. `modifier` is for the <dialog>, which fills the screen. */
  panelModifier?: ModifierChain;
  /** For the area behind the panel. It has no color of its own. */
  scrimModifier?: ModifierChain;
  /** How the panel comes in and leaves. The content stays until it is done. A function gets the panel, e.g. to read its direction. */
  enter?: EnterTransition | ((panel: HTMLElement) => EnterTransition);
  exit?: ExitTransition | ((panel: HTMLElement) => ExitTransition);
  scrimEnter?: EnterTransition;
  scrimExit?: ExitTransition;
  /** For transitions that do not bring one. */
  animationSpec?: OverlaySpec;
  /** What gets the focus. The default is what has autofocus, or else the first control. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Only without `modal`: false leaves the focus where it is, e.g. for a message about cookies. */
  takesFocus?: boolean;
  /** false ignores Escape, presses outside, and the back button, e.g. while something is being saved. */
  dismissible?: boolean;
  /** Return true when the key was handled. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
  /** Runs once it is on the page, before the first frame. The result runs when it closes. */
  onShown?: (panel: HTMLElement) => (() => void) | void;
}

// One cell as large as the screen, so sizes in percent are percent of the screen.
const frame = Modifier.css({ "grid-template": "minmax(0,1fr) / minmax(0,1fr)" });
const panel = plainPanel.then(scrollStop());

/**
 * The native <dialog> without a look: the focus moves in and back, Escape and a press outside ask to close it, and the
 * page behind it stays in place. A panel at an edge is the same thing in another place:
 *
 *   BasicDialog({
 *     open, onDismissRequest, label: "Menu", contentAlignment: Alignment.CenterEnd,
 *     panelModifier: Modifier.width(320).height("100%").background("white"),
 *     enter: slideInHorizontally((width) => width), exit: slideOutHorizontally((width) => width),
 *   }, () => ...);
 */
export const BasicDialog = (p: BasicDialogProps, content: Content): void => {
  usePlainCss();
  const { modal = true, contentAlignment: at = Alignment.Center, enter, exit } = p;
  ModalSurface({ ...p, modifier: undefined }, {
    aria: { role: p.role === "alertdialog" ? p.role : null, "aria-label": p.label, "aria-labelledby": p.labelledBy, "aria-describedby": p.describedBy },
    dialog: p.modifier,
    frame: frame.css({ "align-items": at.block, "justify-items": at.inline }),
    panel: panel.then(p.panelModifier),
    scrim: p.scrimModifier,
    enter: typeof enter === "function" ? enter : () => enter,
    exit: typeof exit === "function" ? exit : () => exit,
    scrimEnter: p.scrimEnter, scrimExit: p.scrimExit, animationSpec: p.animationSpec,
    floats: !modal, takesFocus: p.takesFocus, initialFocus: p.initialFocus, dismissible: p.dismissible, onKeyEvent: p.onKeyEvent, onShown: p.onShown,
  }, content);
};
