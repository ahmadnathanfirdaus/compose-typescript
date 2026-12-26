import {
  Announcement, DisposableEffect, Element, Icon, Modifier, mutableStateOf, remember, rememberElementRef, rememberUpdatedState, type WithModifier,
} from "../../framework.ts";
import { rememberHaptics } from "../../device/index.ts";
import { rememberFilePicker } from "../../files/index.ts";
import { QrScannerPreview, type QrScannerState } from "../../qr/index.ts";
import { Button } from "../button/button.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { BLACK, onPicture, SHADE } from "../player/on-picture.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { AimFrame, FoundMarks } from "./aim.ts";
import { CameraOff } from "./camera-off.ts";
import { SCAN } from "./icons.ts";
import { QrScannerDefaults, type QrScannerLabels } from "./labels.ts";
import type { QrScannerLook } from "./look.ts";
import { ScannerControls } from "./scanner-controls.ts";

export interface QrScannerProps extends WithModifier, QrScannerLook {
  /** From rememberQrScanner(). Its onScan gets what was found. */
  scanner: QrScannerState;
  labels?: Partial<QrScannerLabels>;
  /** Starts the camera as soon as this shows, for a scanner that opens after a click. Default: false, with a button that starts it. */
  autoStart?: boolean;
  /** A button that reads a photo or a screenshot, for people who cannot or do not want to use the camera. Default: true */
  imagePicker?: boolean;
  /** A short vibration for every code, on phones that can. Default: true */
  haptics?: boolean;
}

/** Long enough to be read, and gone before the next code. */
const FOUND_MILLIS = 2000;
const HINT_MILLIS = 10_000;
/** It grows with the size of the text, also on a low screen. */
const ROOM_FOR_WORDS = "max(80dvh, 22rem)";

/** What is going on, in one line. The same words are seen and read aloud. */
const rememberStatus = (scanner: QrScannerState, labels: QrScannerLabels): string => {
  const { isActive, isPaused, lastScan, imageProblem, isReadingImage } = scanner;
  const isFresh = remember(() => mutableStateOf(false));
  const isSlow = remember(() => mutableStateOf(false));
  DisposableEffect(lastScan, isActive, isPaused, () => {
    isSlow.value = false;
    if (!isActive || isPaused) return;
    const timer = setTimeout(() => { isSlow.value = true; }, HINT_MILLIS);
    return () => clearTimeout(timer);
  });
  DisposableEffect(lastScan, () => {
    isFresh.value = lastScan !== null;
    if (!lastScan) return;
    const timer = setTimeout(() => { isFresh.value = false; }, FOUND_MILLIS);
    return () => clearTimeout(timer);
  });
  if (isReadingImage) return labels.readingImage;
  if (imageProblem) return imageProblem === "no-code" ? labels.noCodeInImage : labels.imageNotReadable;
  if (isFresh.value || (isPaused && lastScan)) return labels.found;
  if (scanner.isStarting) return labels.starting;
  if (!isActive) return scanner.error ? labels.error[scanner.error.kind] : "";
  if (isPaused) return labels.paused;
  if (!scanner.frameSize) return labels.starting;
  return isSlow.value ? labels.hint : labels.aim;
};

/**
 * The camera with everything around it: a frame to aim with, the light, other cameras, zoom, a picture instead of the camera, and words
 * for whatever goes wrong. As large as the modifier says; without one it is a square as wide as its place. The camera is off as soon as
 * this leaves the page.
 *
 * It never opens what it found. Show people what the code says, and let them decide: see readQrContent().
 */
export const QrScanner = (props: QrScannerProps): void => {
  const p: QrScannerProps = { ...props, ...lookFor("qrScanner", props) };
  const { scanner, colors = {} } = p;
  const labels = { ...QrScannerDefaults.labels, ...p.labels };
  const { isActive, lastScan } = scanner;
  const area = rememberElementRef();
  const haptics = rememberHaptics();
  const vibrates = rememberUpdatedState(p.haptics !== false);
  const status = rememberStatus(scanner, labels);
  const picker = rememberFilePicker({ accept: "image/*", onPick: ({ files }) => { if (files[0]) void scanner.scanImage(files[0]); } });
  const onChooseImage = p.imagePicker === false ? null : picker.open;

  DisposableEffect(scanner, () => {
    if (p.autoStart && !scanner.isActive) void scanner.start();
    return () => scanner.stop();
  });
  DisposableEffect(lastScan, () => {
    if (lastScan && vibrates.value) haptics.perform("success");
  });
  // The button that was pressed goes away with the camera on, and the focus would be lost with it.
  const start = async () => {
    if (await scanner.start()) area.current?.focus({ preventScroll: true });
  };
  const resume = () => {
    scanner.resume();
    area.current?.focus({ preventScroll: true });
  };

  const shape = Modifier.borderRadius(Shapes.medium);
  const place = isActive
    ? Modifier.background(BLACK).then(shape).css({ overflow: "hidden" })
    : sunken(colors.container ?? Colors.well, Shapes.medium).color(colors.content ?? Colors.onSurface);
  Element("div", {
    ref: area,
    modifier: Modifier.fillMaxWidth().css({ "aspect-ratio": "1", isolation: "isolate", "max-height": isActive ? "80dvh" : ROOM_FOR_WORDS, ...(!isActive && { display: "grid", "align-content": "center" }) }).position("relative")
      .then(place).overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle })).overrideWith(p.modifier),
    attrs: { role: "group", "aria-label": labels.scanner, tabindex: -1 },
  }, () => {
    if (isActive) CameraOn({ look: p, scanner, labels, status, onChooseImage, onResume: resume });
    else CameraOff({ look: p, scanner, labels, onStart: () => void start(), onChooseImage });
    Announcement(status, lastScan);
  });
};

/** Room on both sides of the words at the top, for a button of the dialog around it. */
export const BESIDE_STATUS = "--k-qr-beside-status";

interface CameraOnProps {
  scanner: QrScannerState;
  labels: QrScannerLabels;
  look: QrScannerLook;
  status: string;
  onChooseImage: (() => void) | null;
  onResume: () => void;
}
const CameraOn = ({ scanner, labels, look, status, onChooseImage, onResume }: CameraOnProps): void => {
  const { parts = {} } = look;
  const isMirrored = scanner.camera.facing === "front";
  const whole = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize();
  // Not the area itself, whose focus ring lies on the page and needs the colors of the page.
  Element("div", { modifier: onPicture.then(whole) }, () => {
    QrScannerPreview({ scanner, contentDescription: labels.picture, mirrored: isMirrored, modifier: whole });
    AimFrame(look);
    FoundMarks({ scanner, look, isMirrored });
    Element("div", { modifier: Modifier.position("absolute", { top: 0, left: 0, right: 0 }).css({
      display: "flex", "justify-content": "center", "pointer-events": "none", padding: `max(${Spacing.medium}, env(safe-area-inset-top)) max(${Spacing.medium}, var(${BESIDE_STATUS}, 0px))`,
    }) }, () => {
      Text(status, {
        style: { ...Typography.label, ...look.textStyle }, textAlign: "center",
        // It is read aloud from another place, once, and not again by somebody who looks around.
        modifier: Modifier.background(SHADE).borderRadius(Shapes.extraSmall).padding({ horizontal: 12, vertical: 6 }).attr("aria-hidden", "true").overrideWith(parts.status),
      });
    });
    // Below the middle, where the code is that people want to look at.
    if (scanner.isPaused) {
      Element("div", { modifier: whole.css({ display: "grid", "place-items": "end center", "padding-bottom": `calc(${Sizes.row} + 32px)`, "pointer-events": "none" }) }, () => {
        Button({ onClick: onResume, leadingIcon: () => Icon(SCAN), modifier: Modifier.css({ "pointer-events": "auto" }).overrideWith(parts.startButton) }, () => Text(labels.resume));
      });
    }
    ScannerControls({ scanner, labels, look, onChooseImage });
  });
};
