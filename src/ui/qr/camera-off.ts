import { Alignment, Arrangement, Column, Element, Icon, Modifier } from "../../framework.ts";
import type { DeviceErrorKind } from "../../permissions/index.ts";
import type { QrScannerState } from "../../qr/index.ts";
import { Button } from "../button/button.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { Colors, Spacing, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { SCAN } from "./icons.ts";
import type { QrScannerLabels } from "./labels.ts";
import type { QrScannerLook } from "./look.ts";

export interface CameraOffProps {
  scanner: QrScannerState;
  labels: QrScannerLabels;
  look: QrScannerLook;
  onStart: () => void;
  onChooseImage: (() => void) | null;
}
/** Nothing that people do makes a camera appear, or http secure. */
const FINAL: readonly DeviceErrorKind[] = ["insecure", "unsupported"];

/** What people see until the camera is on, and when it cannot be: what is wrong, and the way with a picture, which always works. */
export const CameraOff = ({ scanner, labels, look, onStart, onChooseImage }: CameraOffProps): void => {
  const { parts = {}, textStyle } = look;
  const colors = fittingColors(look.colors);
  const { imageProblem } = scanner;
  const error = scanner.error ?? scanner.unsupportedReason;
  const imageText = scanner.isReadingImage ? labels.readingImage : imageProblem ? labels[imageProblem === "no-code" ? "noCodeInImage" : "imageNotReadable"] : null;
  // The last thing that somebody tried is what the words are about.
  const text = imageText ?? (error ? labels.error[error.kind] : labels.intro);
  const isWrong = !scanner.isReadingImage && Boolean(imageProblem ?? error);
  Column({
    modifier: Modifier.fillMaxWidth().padding(look.contentPadding ?? Spacing.extraLarge).css({ "text-align": "center", gap: Spacing.large }),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.Center,
  }, () => {
    Element("div", { modifier: Modifier.color(colors.icon ?? colors.label ?? Colors.muted).css({ display: "flex" }).overrideWith(parts.icon) }, () => Icon(SCAN, { size: 48, strokeWidth: 1.5 }));
    Text(text, {
      style: { ...Typography.body, ...textStyle }, color: isWrong ? (colors.error ?? Colors.error) : colors.content,
      modifier: Modifier.widthIn({ max: 360 }).overrideWith(parts.text),
    });
    if (!error || !FINAL.includes(error.kind)) {
      Button({ onClick: onStart, loading: scanner.isStarting, modifier: parts.startButton }, () => Text(error ? labels.retry : labels.start));
    }
    if (onChooseImage) Button({ variant: "text", onClick: onChooseImage, loading: scanner.isReadingImage, modifier: parts.imageButton }, () => Text(labels.chooseImage));
  });
};
