import { CameraPreview, type CameraPreviewProps } from "../../device/index.ts";
import { Modifier } from "../../style/modifier.ts";
import type { QrScannerState } from "./qr-scanner-state.ts";

export interface QrScannerPreviewProps extends Omit<CameraPreviewProps, "camera"> {
  scanner: QrScannerState;
}
/** What the camera sees. Only the part of the picture that shows here is read. It stands still while the scanner is paused. */
export const QrScannerPreview = ({ scanner, modifier, ...rest }: QrScannerPreviewProps): void => {
  const isCropped = rest.contentScale !== "contain";
  const { isPaused } = scanner;
  CameraPreview({
    ...rest, camera: scanner.camera,
    modifier: Modifier.then(modifier)
      .attach({ name: "qr-scanner-preview", key: `${isCropped}`, value: scanner, setup: (el, read) => read().watch(el as HTMLVideoElement, isCropped) })
      .attach({
        name: "qr-scanner-pause", key: `${isPaused}`, value: null,
        setup: (el) => {
          if (!isPaused) return;
          const video = el as HTMLVideoElement;
          video.pause();
          return () => void video.play()?.catch(() => {});
        },
      }),
  });
};
