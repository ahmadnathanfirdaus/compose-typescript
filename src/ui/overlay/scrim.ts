import { fadeIn, fadeOut, Modifier } from "../../framework.ts";
import type { ModalParts } from "../../building-blocks/index.ts";
import { Colors } from "../theme/theme.ts";
import { themeSpeed, type Speed } from "./theme-speed.ts";

/** The shade behind everything that blocks the page, and how fast the whole of it moves. */
export const shaded = (speed: Speed) => ({
  scrim: Modifier.background(Colors.scrim), scrimEnter: fadeIn(), scrimExit: fadeOut(), animationSpec: themeSpeed(speed),
}) satisfies Partial<ModalParts>;
