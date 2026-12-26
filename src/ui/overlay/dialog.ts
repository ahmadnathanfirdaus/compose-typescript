import { fadeIn, fadeOut, slideIn, slideInVertically, slideOut, slideOutVertically } from "../../animation/enter-exit.ts";
import type { ModalParts } from "../../basic/overlay/modal-controller.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { ModalSurface, type ModalProps } from "./modal-surface.ts";
import { shaded } from "./scrim.ts";

export interface DialogProps extends ModalProps {
  /** Dialog name for screen readers. */
  label: string;
}

const slightlyBelow = () => 8;
/** In the middle of the screen, with a margin that also stays on the smallest phones. */
export const centered = {
  frame: Modifier.css({ "place-items": "center" }),
  panel: Modifier
    .css({ width: "min(560px, calc(100vw - 32px))", "max-height": "calc(100dvh - 32px - var(--k-keyboard,0px))", overflow: "auto" })
    .borderRadius(Shapes.medium),
  surface: Modifier.background(Colors.surface).padding(24).borderRadius(Shapes.medium),
  ...shaded("fast"),
  enter: () => fadeIn().plus(slideInVertically(slightlyBelow)),
  exit: () => fadeOut().plus(slideOutVertically(slightlyBelow)),
} satisfies Partial<ModalParts>;

export const Dialog = (p: DialogProps, content: Content): void => {
  ModalSurface(p, { ...centered, aria: { "aria-label": p.label } }, content);
};

/** Fully past the end of the line: right, or left in languages written from right to left. */
const pastEnd = (panel: HTMLElement) => ({ width }: { width: number }) =>
  ({ x: getComputedStyle(panel).direction === "rtl" ? -width : width, y: 0 });

const drawer = {
  frame: Modifier.css({ "justify-items": "end" }),
  panel: Modifier.css({ width: "min(360px, 88vw)", height: "calc(100dvh - var(--k-keyboard,0px))" }),
  surface: Modifier.fillMaxSize().background(Colors.surface).padding(20).verticalScroll(),
  ...shaded("medium"),
  enter: (panel) => slideIn(pastEnd(panel)),
  exit: (panel) => slideOut(pastEnd(panel)),
} satisfies Partial<ModalParts>;

/** A panel from the right edge, typically used for the menu on phones. */
export const Drawer = (p: DialogProps, content: Content): void => {
  ModalSurface(p, { ...drawer, aria: { "aria-label": p.label } }, content);
};

export interface FullScreenDialogProps extends DialogProps {
  /** On screens of 640px and wider, an ordinary dialog in the middle. */
  onlyOnPhones?: boolean;
  /** Return true when the key was handled. For viewers that use the arrow keys, for example. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
}

const slightlyLower = () => 24;
const fullScreen = {
  frame: Modifier,
  panel: Modifier.css({ width: "100%", height: "calc(100dvh - var(--k-keyboard,0px))", overflow: "auto" }),
  surface: Modifier.position("relative").fillMaxWidth().css({ "min-height": "100%" }).background(Colors.surface),
  ...shaded("fast"),
  enter: () => fadeIn().plus(slideInVertically(slightlyLower)),
  exit: () => fadeOut().plus(slideOutVertically(slightlyLower)),
} satisfies Partial<ModalParts>;
const fullScreenOnPhones = {
  ...fullScreen,
  frame: Modifier.sm((m) => m.css({ "place-items": "center" })),
  panel: fullScreen.panel.borderRadius(0).sm((m) => m.css({
    width: "min(560px, calc(100vw - 32px))", height: "auto", "max-height": "calc(100dvh - 32px - var(--k-keyboard,0px))", "border-radius": Shapes.medium,
  })),
};

/**
 * Covers the whole screen, for viewers and long forms. The content brings its own close button, because there is no
 * "outside" to click. For a fixed height that content can fill, pass Modifier.height("100%").
 */
export const FullScreenDialog = (p: FullScreenDialogProps, content: Content): void => {
  ModalSurface(p, { ...(p.onlyOnPhones ? fullScreenOnPhones : fullScreen), onKeyEvent: p.onKeyEvent, aria: { "aria-label": p.label } }, content);
};
