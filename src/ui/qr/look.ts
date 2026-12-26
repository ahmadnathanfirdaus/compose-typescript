import type { Look } from "../look/customize.ts";

/** `container` and `content` are for the area before the camera is on. `frame` shows where to aim, and `mark` lies around a code that was found. */
export type QrScannerColors = "container" | "content" | "icon" | "error" | "frame" | "scrim" | "mark" | "controls";
/** `status` is the line that says what is going on, `controls` the row at the bottom, and `button` every small button in it. */
export type QrScannerParts = "icon" | "text" | "startButton" | "imageButton" | "frame" | "mark" | "status" | "controls" | "button";
/** What lies on the camera picture always has the dark colors of the theme. */
export interface QrScannerLook extends Look<QrScannerColors, QrScannerParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { qrScanner: QrScannerLook }
}
