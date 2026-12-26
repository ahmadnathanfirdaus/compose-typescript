import { DisposableEffect, Icon, Modifier } from "../../framework.ts";
import { IconButton } from "../button/button.ts";
import { FullScreenDialog } from "../overlay/index.ts";
import { onPicture } from "../player/on-picture.ts";
import { Sizes, Spacing } from "../theme/theme.ts";
import { CLOSE } from "./icons.ts";
import { QrScannerDefaults } from "./labels.ts";
import { BESIDE_STATUS, QrScanner, type QrScannerProps } from "./qr-scanner.ts";

export interface QrScannerDialogProps extends Omit<QrScannerProps, "autoStart"> {
  open: boolean;
  /** The close button, Escape, or the back button. */
  onDismissRequest: () => void;
  /** Lets the back button of a phone close it, by a step in the history. Chrome on Android does that by itself. */
  closeOnBack?: boolean;
}

/** The scanner over the whole screen. Open it from a click: the camera starts right away, and is off again as soon as `open` is false. */
export const QrScannerDialog = ({ open, onDismissRequest, closeOnBack, ...p }: QrScannerDialogProps): void => {
  const labels = { ...QrScannerDefaults.labels, ...p.labels };
  const { scanner } = p;
  // The dialog fades out for a moment, and the camera should not wait for that.
  DisposableEffect(open, () => (open ? scanner.stop : undefined));
  FullScreenDialog({ open, onDismissRequest, closeOnBack, label: labels.scanner, modifier: Modifier.css({ overflow: "hidden" }) }, () => {
    // First, so it is where the focus starts.
    IconButton({
      contentDescription: labels.close, onClick: onDismissRequest, variant: "outlined",
      modifier: onPicture.position("absolute", { top: `max(${Spacing.medium}, env(safe-area-inset-top))` }).css({ "inset-inline-start": `max(${Spacing.medium}, env(safe-area-inset-left))` }).zIndex(1),
    }, () => Icon(CLOSE));
    QrScanner({ ...p, autoStart: true, shape: p.shape ?? 0, modifier: Modifier.height("100%").css({ "aspect-ratio": "auto", "max-height": "none", [BESIDE_STATUS]: `calc(${Sizes.control} + 2 * ${Spacing.medium})` }).then(p.modifier) });
  });
};
