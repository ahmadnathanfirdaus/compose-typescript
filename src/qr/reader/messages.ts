import type { ImageErrorKind } from "../../image/image-error.ts";
import type { DetectedCode } from "../types.ts";
import type { Pixels } from "./pixel-reader.ts";

export type ReadJob =
  /** One picture of a camera. The next one follows at once, so it is only looked at in one size. */
  | { kind: "frame"; bitmap: ImageBitmap; longSide: number }
  /** For browsers where a worker has no canvas: the page has drawn it already. */
  | { kind: "pixels"; pixels: Pixels }
  /** A single picture, which is worth a longer look. */
  | { kind: "picture"; bitmap: ImageBitmap }
  | { kind: "file"; file: Blob };

export interface ToWorker {
  id: number;
  job: ReadJob;
}
export type FromWorker =
  /** `hasCanvas`: without it, only jobs with pixels work. */
  | { type: "ready"; hasCanvas: boolean }
  | { type: "done"; id: number; codes: DetectedCode[] }
  | { type: "failed"; id: number; kind: ImageErrorKind | "other"; message: string };
