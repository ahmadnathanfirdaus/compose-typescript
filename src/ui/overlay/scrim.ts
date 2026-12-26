import { fadeIn, fadeOut, Modifier, type BasicDialogProps, type ModifierChain } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";
import { themeSpeed, type Speed } from "./theme-speed.ts";

/** The shade behind everything that blocks the page, and how fast the whole of it moves. */
export const shaded = (speed: Speed, own?: ModifierChain) => ({
  scrimModifier: Modifier.background(Colors.scrim).overrideWith(own), scrimEnter: fadeIn(), scrimExit: fadeOut(), animationSpec: themeSpeed(speed),
}) satisfies Partial<BasicDialogProps>;
