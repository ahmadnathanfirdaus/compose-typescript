import { Modifier } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import type { CameraState } from "./camera.ts";

export interface CameraPreviewProps extends WithModifier {
  camera: CameraState;
  /** Read by screen readers. */
  contentDescription: string;
  /** Default: true for the front camera, as people expect from a mirror. */
  mirrored?: boolean;
  /** Default: "cover" */
  contentScale?: "cover" | "contain";
}
/** What the camera sees now. Several previews can show the same camera. Empty while the camera is off. */
export const CameraPreview = (p: CameraPreviewProps): void => {
  const { camera } = p;
  const { stream } = camera;
  const mirrored = p.mirrored ?? (stream !== null && camera.facing === "front");
  Element("video", {
    modifier: Modifier.fillMaxWidth().css({ "object-fit": p.contentScale ?? "cover", ...(mirrored && { transform: "scaleX(-1)" }) })
      .then(p.modifier)
      .attach({
        name: "camera-preview", key: stream, value: camera,
        setup: (el, read) => (stream ? read().show(el as HTMLVideoElement, stream) : undefined),
      }),
    attrs: { playsinline: true, muted: true, autoplay: true, "aria-label": p.contentDescription },
  });
};
