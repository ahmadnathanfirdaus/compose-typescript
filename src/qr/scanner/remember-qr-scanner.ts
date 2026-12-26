import { rememberCamera, rememberPageVisibility, type CameraOptions } from "../../device/index.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import type { CodeFormat, DetectedCode } from "../types.ts";
import { QrScannerState } from "./qr-scanner-state.ts";

/** Apart from onScan, only read when the scanner is created. */
export interface QrScannerOptions extends Pick<CameraOptions, "facing" | "deviceId" | "resolution"> {
  /** Called once for a code, also while it stays in view. Its text comes from a stranger: see readQrContent(). */
  onScan: (code: DetectedCode) => void;
  /** Default: ["qr_code"], which works in every browser. */
  formats?: readonly CodeFormat[];
  /** How long a code has to be out of view until it counts as new. Default: 2000 */
  repeatAfterMillis?: number;
  /** Report every code in view, for example while counting goods. Default: false, only the one nearest to the middle. */
  multiple?: boolean;
  /** How often it looks, at most. Default: 12 */
  framesPerSecond?: number;
}

/**
 * Reads codes with the camera. It is off until start(), pauses while the page is hidden, and the light on the device goes out when
 * the composable leaves. Show the picture with QrScannerPreview.
 */
export const rememberQrScanner = (options: QrScannerOptions): QrScannerState => {
  const latest = rememberUpdatedState(options.onScan);
  const { facing, deviceId, resolution } = options;
  const camera = rememberCamera({ facing, deviceId, resolution });
  const { isVisible } = rememberPageVisibility();
  const scanner = remember(camera, () => {
    const { formats = ["qr_code"], repeatAfterMillis = 2000, multiple = false, framesPerSecond = 12 } = options;
    return new QrScannerState(camera, { formats, repeatAfterMillis, multiple, framesPerSecond }, (code) => latest.value(code));
  });
  const stream = isVisible && !scanner.isPaused ? camera.stream : null;
  DisposableEffect(scanner, stream, () => (stream ? scanner.follow(stream) : undefined));
  return scanner;
};
