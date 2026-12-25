import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import type { ImageRect, ImageSize, ProcessImageOptions } from "../types.ts";
import {
  maxZoomOf, moveCrop, resizeCrop, startCrop, turnCrop, zoomCrop, zoomOf, type Crop, type CropRules, type Handle, type Point,
} from "./crop-geometry.ts";

export interface ImageCropperOptions {
  /** Width divided by height: 1 for a profile picture, 16 / 6 for a cover. Without it people choose the shape themselves. */
  aspectRatio?: number;
  /** Shortest side of the result, in pixels of the picture. Zooming in stops there. Defaults to 48. */
  minSide?: number;
}
/** Pass these to processImage(), together with the size you want. */
export type CropOptions = Pick<ProcessImageOptions, "rotate"> & { crop: ImageRect };

/**
 * What is cut out of a picture. All properties are state.
 *
 *   const cropper = rememberImageCropper({ aspectRatio: 1 });
 *   ImageCropper({ state: cropper, src: file, ... });
 *   // On save:
 *   processImage(file, { ...cropper.toOptions(), resize: { width: 512, height: 512, fit: "cover" } });
 */
export class ImageCropperState {
  private readonly ratio;
  private readonly minSide: number;
  private readonly picture = mutableStateOf<ImageSize | null>(null);
  private readonly current = mutableStateOf<Crop | null>(null);
  private source: unknown = null;

  constructor({ aspectRatio, minSide = 48 }: ImageCropperOptions = {}) {
    this.ratio = mutableStateOf<number | null>(aspectRatio ?? null);
    this.minSide = minSide;
  }

  /** false until the picture has been loaded. */
  get isReady(): boolean { return this.picture.value !== null; }
  get aspectRatio(): number | null { return this.ratio.value; }
  /** Of the upright picture; null until it has been loaded. */
  get pictureSize(): ImageSize | null { return this.picture.value; }
  get crop(): Crop | null { return this.current.value; }
  /** 1 shows as much of the picture as possible. */
  get zoom(): number { return this.read(zoomOf) ?? 1; }
  get maxZoom(): number { return this.read(maxZoomOf) ?? 1; }

  /** null until the picture has been loaded. */
  toOptions(): CropOptions | null {
    const crop = this.current.value;
    return crop && { ...(crop.rotate && { rotate: crop.rotate }), crop: crop.rect };
  }

  /** null for any shape. Starts again from the middle. */
  setAspectRatio(ratio: number | null): void {
    if (ratio === this.ratio.value) return;
    this.ratio.value = ratio;
    this.change((rules, crop) => startCrop(rules, crop.rotate));
  }
  /** Moves the frame over the picture, in pixels of the picture. */
  moveBy(by: Point): void { this.change((rules, crop) => moveCrop(rules, crop, by)); }
  /** `at` is the point of the picture that stays in place; the middle of the frame by default. */
  zoomBy(factor: number, at?: Point): void { this.change((rules, crop) => zoomCrop(rules, crop, factor, at)); }
  zoomTo(zoom: number): void { this.zoomBy(zoom / this.zoom); }
  resizeBy(handle: Handle, by: Point): void { this.change((rules, crop) => resizeCrop(rules, crop, handle, by)); }

  // Arrow functions, so they can be passed as onClick.
  readonly rotateLeft = (): void => this.change((rules, crop) => turnCrop(rules, crop, -1));
  readonly rotateRight = (): void => this.change((rules, crop) => turnCrop(rules, crop, 1));
  readonly reset = (): void => this.change((rules) => startCrop(rules));

  /** Called by ImageCropper once the size is known. The same picture shown again keeps what was chosen. */
  onPictureLoaded(source: unknown, size: ImageSize): void {
    if (this.source === source && this.current.value) return;
    this.source = source;
    this.picture.value = size;
    this.current.value = startCrop(this.rulesFor(size));
  }
  /** Another picture is loading, so the old choice no longer means anything. */
  onPictureChanged(source: unknown): void {
    if (this.source === source) return;
    this.source = null;
    this.picture.value = null;
    this.current.value = null;
  }

  private rulesFor(picture: ImageSize): CropRules {
    return { picture, ratio: this.ratio.value, minSide: this.minSide };
  }
  private read<T>(from: (rules: CropRules, crop: Crop) => T): T | null {
    const [picture, crop] = [this.picture.value, this.current.value];
    return picture && crop && from(this.rulesFor(picture), crop);
  }
  private change(to: (rules: CropRules, crop: Crop) => Crop): void {
    this.current.value = this.read(to);
  }
}

export const rememberImageCropper = (options: ImageCropperOptions = {}): ImageCropperState => {
  const state = remember(() => new ImageCropperState(options));
  DisposableEffect(options.aspectRatio, () => state.setAspectRatio(options.aspectRatio ?? null));
  return state;
};
