import { Alignment, BasicSlider, Icon, Modifier, Row, Element } from "../../framework.ts";
import type { QrScannerState } from "../../qr/index.ts";
import { sliderPlace, sliderSlots, sliderThumb } from "../form/slider-parts.ts";
import { MediaButton } from "../player/media-button.ts";
import { MediaSelect } from "../player/media-select.ts";
import { SHADE } from "../player/on-picture.ts";
import { Spacing } from "../theme/theme.ts";
import { IMAGE, LIGHT, SWITCH } from "./icons.ts";
import type { QrScannerLabels } from "./labels.ts";
import type { QrScannerLook } from "./look.ts";

export interface ScannerControlsProps {
  scanner: QrScannerState;
  labels: QrScannerLabels;
  look: QrScannerLook;
  /** null without a button for pictures. */
  onChooseImage: (() => void) | null;
}

/** Only what this camera can do. Phones have all of it, and a webcam often nothing. */
export const ScannerControls = ({ scanner, labels, look: { colors = {}, parts = {} }, onChooseImage }: ScannerControlsProps): void => {
  const { camera } = scanner;
  const { zoomRange, devices, deviceId } = camera;
  const other = devices.length === 2 ? devices.find(({ id }) => id !== deviceId) : undefined;
  const isEmpty = !camera.hasTorch && !zoomRange && devices.length < 2 && !onChooseImage;
  if (isEmpty) return;
  Row({
    modifier: Modifier.position("absolute", { left: 0, right: 0, bottom: 0 }).background(colors.controls ?? `linear-gradient(transparent, ${SHADE})`)
      .padding({ top: Spacing.large, left: `max(${Spacing.small}, env(safe-area-inset-left))`, right: `max(${Spacing.small}, env(safe-area-inset-right))`, bottom: `max(${Spacing.small}, env(safe-area-inset-bottom))` })
      .overrideWith(parts.controls),
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    if (camera.hasTorch) MediaButton({ label: labels.light, pressed: camera.isTorchOn, onClick: () => void camera.setTorch(!camera.isTorchOn), modifier: parts.button }, () => Icon(LIGHT));
    if (other) MediaButton({ label: labels.otherCamera, onClick: () => void camera.selectDevice(other.id), modifier: parts.button }, () => Icon(SWITCH));
    else if (devices.length > 2) {
      MediaSelect({
        label: labels.cameras, value: deviceId ?? "", options: devices.map(({ id, label }) => ({ value: id, label })), onChange: (id) => void camera.selectDevice(id), modifier: parts.button,
      }, () => Icon(SWITCH));
    }
    if (zoomRange) {
      BasicSlider({
        value: camera.zoom, min: zoomRange.min, max: zoomRange.max, step: zoomRange.step, contentDescription: labels.zoom, valueText: (zoom) => `${Math.round(zoom * 10) / 10}×`,
        onValueChange: (zoom) => void camera.setZoom(zoom),
        modifier: sliderPlace(true).weight(1).margin({ horizontal: Spacing.medium }), ...sliderSlots({}), thumb: ({ isDragging }) => sliderThumb({}, isDragging),
      });
    } else Element("div", { modifier: Modifier.weight(1) });
    if (onChooseImage) MediaButton({ label: labels.chooseImage, title: labels.chooseImage, onClick: onChooseImage, modifier: parts.button }, () => Icon(IMAGE));
  });
};
