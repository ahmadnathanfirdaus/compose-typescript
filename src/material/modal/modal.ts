import { BasicDialog, fadeIn, fadeOut, Modifier, type Content } from "../../framework.ts";
import type { ModalProps as BasicModalProps } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { screenMotion } from "../transitions/theme-motion.ts";

export interface ModalDefaults extends Look<never, "backdrop"> {
  /** Leaves out the shade behind it. The page still cannot be used. */
  hideBackdrop?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { modal: ModalDefaults }
}
export interface ModalProps extends BasicModalProps, ModalDefaults {
  /** Its name for screen readers. */
  contentDescription: string;
  /** false ignores Escape, presses outside, and the back button, e.g. while something is being saved. */
  dismissible?: boolean;
}

/**
 * Anything in the middle of the screen, above a shade, such as a photo. It keeps the keyboard and screen readers, and has no look of its
 * own. For something to decide or to fill in, take a Dialog.
 *
 *   Modal({ open: isOpen, onDismissRequest: close, contentDescription: "Photo" }, () => Image({ src: photo, contentDescription: "The harbor" }));
 */
export const Modal = (props: ModalProps, content: Content): void => {
  const p = { ...props, ...lookFor("modal", props) };
  BasicDialog({
    open: p.open, onDismissRequest: p.onDismissRequest, dismissOnClickOutside: p.dismissOnClickOutside, closeOnBack: p.closeOnBack, dismissible: p.dismissible, label: p.contentDescription,
    enter: fadeIn(), exit: fadeOut(), scrimEnter: fadeIn(), scrimExit: fadeOut(), animationSpec: screenMotion,
    scrimModifier: Modifier.css({ "background-color": p.hideBackdrop ? "transparent" : "rgb(0 0 0/.5)" }).overrideWith(p.parts?.backdrop),
    panelModifier: lookModifier(p).overrideWith(p.modifier),
  }, content);
};
