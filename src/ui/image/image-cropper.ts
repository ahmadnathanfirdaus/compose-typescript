import {
  BasicSlider, mix, animatedStyle, prefersReducedMotion, key, DisposableEffect, remember, mutableStateOf, Alignment, Arrangement, Modifier, onSizeChanged,
  detectDragGestures, pointerInput, detectTapGestures, detectTransformGestures, Element, Box, Column, Row, Icon, type ModifierChain, type MutableState,
  type PointerInputScope, type WithModifier,
} from "../../framework.ts";
import { rememberObjectUrl } from "../../files/index.ts";
import {
  fitView, pictureTransform, type ImageSize, type CropView, type CropHandle as Handle, type CropPoint as Point, type ImageCropperState,
} from "../../image/index.ts";
import { sliderPlace, sliderSlots, sliderThumb } from "../form/slider-parts.ts";
import { thumbLook } from "../form/thumb.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { Colors, Motion, Shapes, Sizes, Spacing } from "../theme/theme.ts";
import { onPicture } from "../player/on-picture.ts";
import { Button, IconButton } from "../button/button.ts";
import { Text } from "../text/text.ts";
import { wheelZoom } from "./wheel-zoom.ts";

export interface ImageCropperLabels {
  /** Name of the area with the picture, e.g. "Crop area". */
  area: string;
  /** How to use it, for people who cannot see or drag: "Press what belongs in the middle. Arrow keys move, plus and minus zoom, brackets rotate." */
  hint?: string;
  zoom: string;
  rotateLeft: string;
  rotateRight: string;
  reset: string;
  /** Instead of the picture when this browser cannot show it. */
  failed: string;
  /** Names of the corners that change the shape. Needed without an aspect ratio. */
  corners?: Record<CornerName, string>;
}
export type CornerName = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

/** `container` is behind the picture, `border` the frame and its lines, and `scrim` what darkens the rest. */
export type ImageCropperColors = "container" | "border" | "scrim" | "handle" | "edge";
/** `area` is the well with the picture, `handle` a corner that can be dragged, and `controls` the row below. */
export interface ImageCropperLook extends Pick<Look<ImageCropperColors, "area" | "frame" | "handle" | "controls">, "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { imageCropper: ImageCropperLook }
}

export interface ImageCropperProps extends WithModifier, ImageCropperLook {
  /** From rememberImageCropper(). Ask it for toOptions() when saving. */
  state: ImageCropperState;
  /** A file from this device, or an address. */
  src: Blob | string;
  labels: ImageCropperLabels;
  /** "circle" only darkens the corners, for pictures that are shown round. The result stays rectangular. */
  shape?: "rectangle" | "circle";
  /** Lines that divide the frame in nine parts. true by default. */
  grid?: boolean;
  /** Height of the area; it is as wide as its parent. */
  height?: number | string;
  /** false hides the zoom slider and buttons, for when you make your own. */
  controls?: boolean;
}

const PADDING = 24;
const KEY_STEP = 10;

/** Where things are on the page. Shared by the picture, the frame, and the corners. */
interface Stage {
  state: ImageCropperState;
  area: MutableState<ImageSize>;
  /** While a corner is dragged the picture must not move, so its place is kept here. */
  held: MutableState<CropView | null>;
  /** After that, the frame glides back to the middle. */
  isSettling: MutableState<boolean>;
}
const viewOf = ({ state, area, held }: Stage): CropView | null =>
  held.value ?? (state.crop && area.value.width ? fitView(state.crop.rect, area.value, PADDING) : null);

/** Choose a part of a picture: drag, pinch, wheel, keyboard, a press on what belongs in the middle, or the slider below it. */
export const ImageCropper = (props: ImageCropperProps): void => {
  const p: ImageCropperProps = { ...props, ...lookFor("imageCropper", props) };
  const { state, src } = p;
  const objectUrl = rememberObjectUrl(typeof src === "string" ? null : src);
  const url = typeof src === "string" ? src : objectUrl;
  const failedFor = remember(() => mutableStateOf<unknown>(null));
  const stage = remember(state, (): Stage => ({
    state, area: mutableStateOf<ImageSize>({ width: 0, height: 0 }), held: mutableStateOf<CropView | null>(null), isSettling: mutableStateOf(false),
  }));
  DisposableEffect(state, src, () => state.onPictureChanged(src));
  const hasFailed = failedFor.value === src;

  Column({ modifier: Modifier.fillMaxWidth().overrideWith(p.modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    if (hasFailed) {
      Box({ modifier: areaLook(p), contentAlignment: Alignment.Center }, () => {
        Text(p.labels.failed, { textAlign: "center", modifier: Modifier.padding(16).attr("role", "alert") });
      });
      return;
    }
    CropArea(p, stage, url, () => { failedFor.value = src; });
    if (p.controls !== false) Controls(state, p.labels, p.parts?.controls);
  });
};

const DEFAULT_HEIGHT = "min(60dvh, 420px)";
/** It takes the hand and the wheel, so it is a well. */
const areaLook = (p: ImageCropperProps): ModifierChain =>
  sunken(p.colors?.container ?? Colors.tray, Shapes.medium).fillMaxWidth().css({ overflow: "hidden" }).height(p.height ?? DEFAULT_HEIGHT).overrideWith(p.parts?.area);

const CropArea = (p: ImageCropperProps, stage: Stage, url: string | null, onFailed: () => void): void => {
  const { state, src, labels } = p;
  const picture = state.pictureSize;
  const { area } = stage;
  // As large as it fits once. From there on only the transform changes, so nothing has to be laid out again.
  const fit = picture && area.value.width ? Math.min(area.value.width / picture.width, area.value.height / picture.height) : 0;
  const base = picture && fit ? { width: picture.width * fit, height: picture.height * fit } : null;
  const settling = stage.isSettling.value ? `all ${Motion.medium} ${Motion.standard}` : "none";

  Element("div", {
    modifier: areaLook(p).position("relative").focusable()
      .css({ "touch-action": "none", "user-select": "none", "-webkit-user-select": "none", cursor: "move", "overscroll-behavior": "contain", "outline-offset": "2px" })
      .then(onSizeChanged((size) => { area.value = size; }))
      .then(pointerInput(stage, (scope) => listenToGestures(scope, stage))),
    attrs: { role: "group", "aria-label": labels.area, "aria-description": labels.hint, "aria-busy": state.isReady ? null : "true" },
    on: { keydown: (e) => { if (e.target === e.currentTarget) onKey(e, stage); } },
  }, () => {
    if (url) {
      Element("img", {
        modifier: Modifier.position("absolute", { top: 0, left: 0 }).css({ "max-width": "none", "transform-origin": "0 0", transition: settling, "pointer-events": "none" })
          .then(animatedStyle(() => {
            const [view, crop] = [viewOf(stage), state.crop];
            return view && crop && picture && base
              ? { width: `${base.width}px`, height: `${base.height}px`, transform: pictureTransform(crop, view, picture, base), opacity: "1" }
              : { width: "auto", height: "auto", transform: "none", opacity: "0" };
          })),
        attrs: { src: url, alt: "", draggable: "false" },
        on: {
          load: (e) => {
            const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
            if (width && height) state.onPictureLoaded(src, { width, height });
            else onFailed();
          },
          error: onFailed,
        },
      });
    }
    if (base) Frame(p, stage, settling);
  });
};

/** At one and two thirds, in both directions. */
const gridOf = (color: string): string => ["to right", "to bottom"].flatMap((side) => ["33.33%", "66.66%"].map((at) =>
  `linear-gradient(${side}, transparent calc(${at} - 0.5px), ${color} calc(${at} - 0.5px), ${color} calc(${at} + 0.5px), transparent calc(${at} + 0.5px))`)).join(",");

const CORNERS: Record<CornerName, Handle> = {
  topLeft: { x: -1, y: -1 }, topRight: { x: 1, y: -1 }, bottomLeft: { x: -1, y: 1 }, bottomRight: { x: 1, y: 1 },
};

const Frame = (p: ImageCropperProps, stage: Stage, settling: string): void => {
  const { state } = stage;
  const { colors = {}, parts = {} } = p;
  // Light on dark in both color modes, because it lies on a picture.
  const line = colors.border ?? Colors.onSurface;
  Element("div", {
    modifier: onPicture.position("absolute", { top: 0, left: 0 }).css({ "pointer-events": "none", transition: settling })
      // The shadow is what darkens everything around the frame.
      .border(2, line).shadow(`0 0 0 9999px ${colors.scrim ?? Colors.scrim}`).borderRadius(p.shape === "circle" ? "50%" : 0)
      .css({ background: p.grid === false ? "none" : gridOf(mix(line, 60, "transparent")) }).overrideWith(parts.frame)
      .then(animatedStyle(() => {
        const [view, crop] = [viewOf(stage), state.crop];
        if (!view || !crop) return { width: "0px", height: "0px", translate: "0px 0px" };
        const { x, y, width, height } = crop.rect;
        return {
          width: `${width * view.scale}px`, height: `${height * view.scale}px`,
          translate: `${view.left + x * view.scale}px ${view.top + y * view.scale}px`,
        };
      })),
    attrs: { "aria-hidden": "true" },
  });
  if (state.aspectRatio !== null) return;
  for (const name of Object.keys(CORNERS) as CornerName[]) key(name, () => Corner(stage, CORNERS[name], p.labels.corners?.[name] ?? "", settling, p));
};

/** Large enough for a finger, with a small mark in the middle that lies on the corner of the frame. */
const Corner = (stage: Stage, handle: Handle, label: string, settling: string, { colors, parts }: ImageCropperLook): void => {
  const { state } = stage;
  const resize = (by: Point) => {
    const view = viewOf(stage);
    if (view) state.resizeBy(handle, { x: by.x / view.scale, y: by.y / view.scale });
  };
  Element("button", {
    modifier: Modifier.position("absolute", { top: 0, left: 0 }).size(44).padding(0).margin(-22).zIndex(1)
      .css({
        display: "grid", "place-items": "center", border: "0", background: "none", "touch-action": "none", transition: settling,
        cursor: handle.x === handle.y ? "nwse-resize" : "nesw-resize",
      })
      .then(animatedStyle(() => {
        const [view, crop] = [viewOf(stage), state.crop];
        if (!view || !crop) return { translate: "0px 0px" };
        const { x, y, width, height } = crop.rect;
        return { translate: `${view.left + (handle.x < 0 ? x : x + width) * view.scale}px ${view.top + (handle.y < 0 ? y : y + height) * view.scale}px` };
      }))
      .then(pointerInput(handle, (scope) => {
        // The area below would move the picture at the same time.
        scope.on("pointerdown", (e) => e.stopPropagation());
        detectDragGestures(scope, {
          onDragStart: () => { stage.held.value = viewOf(stage); },
          onDrag: resize,
          onDragEnd: () => settle(stage),
          onDragCancel: () => settle(stage),
        }, { startImmediately: true });
      })),
    attrs: { type: "button", "aria-label": label },
    on: {
      // Not a press on the picture below.
      click: (e) => e.stopPropagation(),
      keydown: (e) => {
        const step = arrowStep(e);
        if (!step) return;
        e.preventDefault();
        resize(step);
      },
    },
  }, () => Element("span", { modifier: thumbLook({ color: colors?.handle, edge: colors?.edge, shape: Shapes.extraSmall, height: Sizes.edgeSmall }).size(18).overrideWith(parts?.handle) }));
};

const SETTLE_MS = 300;
const settle = ({ held, isSettling }: Stage): void => {
  if (!prefersReducedMotion()) {
    isSettling.value = true;
    setTimeout(() => { isSettling.value = false; }, SETTLE_MS);
  }
  held.value = null;
};

const ARROWS: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
/** In px on the page. Shift takes larger steps. */
const arrowStep = (e: KeyboardEvent): Point | null => {
  const arrow = ARROWS[e.key];
  if (!arrow || e.ctrlKey || e.altKey || e.metaKey) return null;
  const step = KEY_STEP * (e.shiftKey ? 5 : 1);
  return { x: arrow.x * step, y: arrow.y * step };
};

const onKey = (e: KeyboardEvent, stage: Stage): void => {
  const { state } = stage;
  const view = viewOf(stage);
  if (!view || e.ctrlKey || e.altKey || e.metaKey) return;
  const step = arrowStep(e);
  if (step) state.moveBy({ x: step.x / view.scale, y: step.y / view.scale });
  else if (e.key === "+" || e.key === "=") state.zoomBy(1.2);
  else if (e.key === "-") state.zoomBy(1 / 1.2);
  else if (e.key === "[") state.rotateLeft();
  else if (e.key === "]") state.rotateRight();
  else if (e.key === "0") state.reset();
  else return;
  e.preventDefault();
};

const listenToGestures = (scope: PointerInputScope, stage: Stage): void => {
  const { state } = stage;
  const zoomAt = (factor: number, at: Point) => {
    const view = viewOf(stage);
    if (view) state.zoomBy(factor, { x: (at.x - view.left) / view.scale, y: (at.y - view.top) / view.scale });
  };
  detectTransformGestures(scope, {
    onTransform: ({ pan, zoom, centroid }) => {
      const view = viewOf(stage);
      if (!view) return;
      // The finger holds the picture, so the frame goes the other way.
      state.moveBy({ x: -pan.x / view.scale, y: -pan.y / view.scale });
      if (zoom !== 1) zoomAt(zoom, centroid);
    },
  });
  // The same as dragging, for people who can press but not drag.
  detectTapGestures(scope, {
    onTap: (at) => {
      const [view, rect] = [viewOf(stage), state.crop?.rect];
      if (!view || !rect) return;
      state.moveBy({ x: (at.x - view.left) / view.scale - rect.width / 2, y: (at.y - view.top) / view.scale - rect.height / 2 });
      settle(stage);
    },
  });
  wheelZoom(scope, zoomAt);
};

const ROTATE_LEFT = ["M4 11a8 8 0 1 1 2.3 6.7", "M4 5v6h6"];
const ROTATE_RIGHT = ["M20 11a8 8 0 1 0-2.3 6.7", "M20 5v6h-6"];
const SLIDER_STEPS = 100;

const Controls = (state: ImageCropperState, labels: ImageCropperLabels, modifier?: ModifierChain): void => {
  const { zoom, maxZoom, isReady } = state;
  // Every step on the slider makes the picture larger by the same factor, which feels even.
  const position = maxZoom > 1 ? Math.round((Math.log(zoom) / Math.log(maxZoom)) * SLIDER_STEPS) : 0;
  Row({ modifier: Modifier.fillMaxWidth().overrideWith(modifier), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(Spacing.small) }, () => {
    IconButton({ contentDescription: labels.rotateLeft, enabled: isReady, onClick: state.rotateLeft }, () => Icon(ROTATE_LEFT));
    IconButton({ contentDescription: labels.rotateRight, enabled: isReady, onClick: state.rotateRight }, () => Icon(ROTATE_RIGHT));
    const isOn = isReady && maxZoom > 1;
    BasicSlider({
      value: position, min: 0, max: SLIDER_STEPS, step: 1, enabled: isOn, contentDescription: labels.zoom, valueText: () => `${Math.round(zoom * 100)}%`,
      onValueChange: (value) => state.zoomTo(maxZoom ** (value / SLIDER_STEPS)),
      modifier: sliderPlace(isOn).weight(1).alpha(isOn ? 1 : 0.5), ...sliderSlots({}), thumb: ({ isDragging }) => sliderThumb({}, isDragging),
    });
    Button({ variant: "text", enabled: isReady, onClick: state.reset, contentPadding: { horizontal: 12, vertical: 4 } }, () => Text(labels.reset));
  });
};
