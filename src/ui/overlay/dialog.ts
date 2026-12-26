import {
  Alignment, BasicDialog, fadeIn, fadeOut, slideIn, slideInVertically, slideOut, slideOutVertically, Modifier, type BasicDialogProps, type Content,
} from "../../framework.ts";
import type { ModalProps } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors, Shapes, Spacing } from "../theme/theme.ts";
import { roundOnFreeSide } from "./free-side.ts";
import { floatingLook, type FloatingColors } from "./popup-surface.ts";
import { shaded } from "./scrim.ts";

/** `scrim` is the shade over the page. */
export interface DialogLook extends Look<FloatingColors, "scrim"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { dialog: DialogLook; drawer: DialogLook; fullScreenDialog: DialogLook }
}

export interface DialogProps extends ModalProps, DialogLook {
  /** Dialog name for screen readers. */
  label: string;
}

const slightlyBelow = () => 8;
const ON_SCREEN = "calc(100dvh - 32px - var(--k-keyboard,0px))";
export const DIALOG_WIDTH = "min(560px, calc(100vw - 32px))";
export const rising = {
  enter: fadeIn().plus(slideInVertically(slightlyBelow)),
  exit: fadeOut().plus(slideOutVertically(slightlyBelow)),
};
/** In the middle of the screen, with a margin that also stays on the smallest phones. */
export const inTheMiddle = (p: Pick<ModalProps, "modifier"> & DialogLook, width = DIALOG_WIDTH) => ({
  panelModifier: Modifier.css({ width, "max-height": ON_SCREEN, overflow: "auto" })
    .then(floatingLook(p, Spacing.extraLarge, Shapes.large)).overrideWith(p.modifier),
  ...shaded("fast", p.parts?.scrim),
  ...rising,
}) satisfies Partial<BasicDialogProps>;

/** A window above the page, for a short task. */
export const Dialog = (props: DialogProps, content: Content): void => {
  const p = { ...props, ...lookFor("dialog", props) };
  BasicDialog({ ...modalOf(p), label: p.label, ...inTheMiddle(p) }, content);
};

/** What the basic dialog needs of the options. The look and the modifier are for its panel. */
export const modalOf = ({ open, onDismissRequest, dismissOnClickOutside, closeOnBack }: ModalProps): ModalProps =>
  ({ open, onDismissRequest, dismissOnClickOutside, closeOnBack });

/** Fully past the end of the line: right, or left in languages written from right to left. */
const pastEnd = (panel: HTMLElement) => ({ width }: { width: number }) =>
  ({ x: getComputedStyle(panel).direction === "rtl" ? -width : width, y: 0 });

/** A panel from the right edge, typically used for the menu on phones. */
export const Drawer = (props: DialogProps, content: Content): void => {
  const p = { ...props, ...lookFor("drawer", props) };
  BasicDialog({
    ...modalOf(p), label: p.label, contentAlignment: Alignment.CenterEnd, ...shaded("medium", p.parts?.scrim),
    panelModifier: Modifier.css({ width: "min(360px, 88vw)", height: "calc(100dvh - var(--k-keyboard,0px))" }).verticalScroll()
      .then(floatingLook({ ...p, shape: undefined }, 20)).then(roundOnFreeSide("start", p.shape ?? Shapes.extraLarge)).overrideWith(p.modifier),
    enter: (panel) => slideIn(pastEnd(panel)),
    exit: (panel) => slideOut(pastEnd(panel)),
  }, content);
};

export interface FullScreenDialogProps extends DialogProps {
  /** On screens of 640px and wider, an ordinary dialog in the middle. */
  onlyOnPhones?: boolean;
  /** Return true when the key was handled. For viewers that use the arrow keys, for example. */
  onKeyEvent?: (event: KeyboardEvent) => boolean | void;
}

/**
 * Covers the whole screen, for viewers and long forms. The content brings its own close button, because there is no
 * "outside" to click.
 */
export const FullScreenDialog = (props: FullScreenDialogProps, content: Content): void => {
  const p = { ...props, ...lookFor("fullScreenDialog", props) };
  const { onlyOnPhones, shape } = p;
  // It takes the place of a page, so it looks like one.
  const colors = onlyOnPhones ? p.colors : { container: Colors.surface, ...p.colors };
  let look = floatingLook({ ...p, colors, shape: undefined }, 0, onlyOnPhones ? 0 : (shape ?? 0)).css({ width: "100%", height: "calc(100dvh - var(--k-keyboard,0px))", overflow: "auto" });
  if (onlyOnPhones) look = look.sm((m) => m.css({ width: DIALOG_WIDTH, height: "auto", "max-height": ON_SCREEN }).borderRadius(shape ?? Shapes.large));
  BasicDialog({
    ...modalOf(p), label: p.label, onKeyEvent: p.onKeyEvent, ...shaded("fast", p.parts?.scrim), ...rising,
    panelModifier: look.overrideWith(p.modifier),
  }, content);
};
