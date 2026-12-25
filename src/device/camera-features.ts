/** The part of a camera track that TypeScript does not know everywhere yet. */
export interface ZoomRange {
  min: number;
  max: number;
  step: number;
}
export interface CameraFeatures {
  hasTorch: boolean;
  /** null when the camera cannot zoom. */
  zoomRange: ZoomRange | null;
}
export const NO_FEATURES: CameraFeatures = { hasTorch: false, zoomRange: null };

export const readFeatures = (track: MediaStreamTrack): CameraFeatures => {
  const { torch, zoom } = (track.getCapabilities?.() ?? {}) as { torch?: boolean | boolean[]; zoom?: Partial<ZoomRange> };
  return {
    // Safari gives a list of possible values, Chrome a boolean.
    hasTorch: Array.isArray(torch) ? torch.includes(true) : Boolean(torch),
    zoomRange: zoom?.max && zoom.max > (zoom.min ?? 1) ? { min: zoom.min ?? 1, max: zoom.max, step: zoom.step || 0.1 } : null,
  };
};

export const applyToTrack = (track: MediaStreamTrack, setting: { torch: boolean } | { zoom: number }): Promise<void> =>
  track.applyConstraints({ advanced: [setting as MediaTrackConstraintSet] });

export type CameraFacing = "front" | "back";

/** Webcams do not say where they point, but they always look at the person. */
export const facingOf = (track: MediaStreamTrack | undefined): CameraFacing => {
  const mode = track?.getSettings().facingMode;
  if (mode) return mode === "environment" ? "back" : "front";
  return /\b(back|rear|environment|belakang)\b/i.test(track?.label ?? "") ? "back" : "front";
};
