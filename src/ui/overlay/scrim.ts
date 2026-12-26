import { fadeIn, fadeOut } from "../../animation/enter-exit.ts";
import type { ModalParts } from "../../basic/overlay/modal-controller.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { themeSpeed, type Speed } from "./theme-speed.ts";

/** The shade behind everything that blocks the page, and how fast the whole of it moves. */
export const shaded = (speed: Speed) => ({
  scrim: Modifier.background(Colors.scrim), scrimEnter: fadeIn(), scrimExit: fadeOut(), animationSpec: themeSpeed(speed),
}) satisfies Partial<ModalParts>;
