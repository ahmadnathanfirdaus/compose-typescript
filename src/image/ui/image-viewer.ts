import { Animatable } from "../../animation/animatable.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { onSizeChanged } from "../../style/modifier/bounds.ts";
import { pointerInput } from "../../style/modifier/pointer-input.ts";
import { Shapes, Typography } from "../../style/theme.ts";
import { IconButton } from "../../ui/button/button.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { CircularProgressIndicator } from "../../ui/feedback/progress.ts";
import { Box } from "../../ui/layout/box.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { Announcement } from "../../ui/loading/announcement.ts";
import { rememberDelayedVisible } from "../../ui/loading/delayed-visible.ts";
import { Icon } from "../../ui/media/media.ts";
import { Text } from "../../ui/text/text.ts";
import type { ImageSize } from "../types.ts";
import { downloadPicture } from "./download-picture.ts";
import { listenToViewer } from "./viewer-gestures.ts";
import { PAGE_SPRING, ViewerZoom, zoomRules } from "./viewer-zoom.ts";

export interface ViewerItem {
  id: string | number;
  src: string;
  /** Read by screen readers. "" only when the caption already says it. */
  contentDescription: string;
  caption?: string;
  /** Lets people zoom before the picture has been loaded. */
  width?: number;
  height?: number;
  /** For the row of small pictures. Defaults to `src`. */
  thumbnailSrc?: string;
  /** For downloads. Defaults to the name the server gives. */
  fileName?: string;
  /** Drawn by `customItem` instead, e.g. a video. */
  isCustom?: boolean;
}

export interface ImageViewerLabels {
  /** Name of the viewer, e.g. "Photos of Sari". */
  viewer: string;
  close: string;
  previous: string;
  next: string;
  /** e.g. "2 of 5". */
  position: (index: number, count: number) => string;
  zoomIn: string;
  zoomOut: string;
  loading: string;
  failed: string;
  /** Without it there is no download button. */
  download?: string;
}

export interface ImageViewerProps<T extends ViewerItem = ViewerItem> extends WithModifier {
  open: boolean;
  items: readonly T[];
  index: number;
  onIndexChange: (index: number) => void;
  onDismissRequest: () => void;
  labels: ImageViewerLabels;
  /** A row of small pictures at the bottom. */
  thumbnails?: boolean;
  /** Your own buttons in the top bar. Use IconButton; the text color there is white. */
  actions?: (item: T) => void;
  /**
   * Added to the picture itself. For a photo that moves from the page into the viewer:
   * `(item, isCurrent) => (isCurrent ? sharedElement({ key: item.id }) : undefined)`.
   */
  pictureModifier?: (item: T, isCurrent: boolean) => ModifierChain | undefined;
  /** For items with `isCustom`. The neighbours are drawn as well, so only play while `isCurrent`. */
  customItem?: (item: T, isCurrent: boolean) => void;
  /** Replaces the built-in download, e.g. to get the original instead of what is shown. */
  onDownload?: (item: T) => void;
}

// Pictures are judged against black, whatever the theme is.
const BLACK = "#000";
const WHITE = "#fff";
const useViewerCss = widgetCss("image-viewer", [
  `@keyframes k-viewer{from{opacity:0}}`,
  `[data-k-viewer]::backdrop{background:transparent}`,
  `[data-k-viewer][open]{animation:k-viewer var(--k-motion-fast) linear}`,
]);

/**
 * Pictures over the whole screen. Pinch, wheel, or double click to zoom, drag to look around, swipe to the next one, and
 * swipe down to close. With the keyboard: arrows, + and -, 0, Home, End, and Escape.
 */
export const ImageViewer = <T extends ViewerItem>(p: ImageViewerProps<T>): void => {
  useViewerCss();
  const dialog = rememberElementRef<HTMLDialogElement>();
  const open = p.open && p.items.length > 0;
  Element("dialog", {
    ref: dialog,
    modifier: Modifier.width("100vw").height("100dvh").color(WHITE).css({ overflow: "hidden", "overscroll-behavior": "none" }).then(p.modifier),
    attrs: { "aria-label": p.labels.viewer, "data-k-viewer": "" },
    on: {
      cancel: (e) => {
        e.preventDefault();
        p.onDismissRequest();
      },
      // Also sent when the whole viewer leaves the page, and then there is nothing left to close.
      close: (e) => {
        if (p.open && e.currentTarget.isConnected) p.onDismissRequest();
      },
    },
  }, () => {
    if (open) Viewer(p, Math.min(p.items.length - 1, Math.max(0, p.index)));
  });
  DisposableEffect(open, () => {
    if (!open) return;
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  });
};

const createViewerState = (index: number, currentSize: () => ImageSize | null) => {
  const area = { width: 0, height: 0 };
  return {
    area,
    position: new Animatable(index),
    pull: new Animatable(0),
    zoom: new ViewerZoom(() => {
      const picture = currentSize();
      return picture && area.width ? zoomRules(picture, area) : null;
    }),
  };
};

const Viewer = <T extends ViewerItem>(p: ImageViewerProps<T>, index: number): void => {
  const { items, labels } = p;
  const count = items.length;
  const latest = rememberUpdatedState({ p, index });
  /** Known once a picture has been loaded. Nothing on the page depends on it, so it is no state. */
  const sizes = remember(() => new Map<ViewerItem["id"], ImageSize>());
  const viewer = remember(() => createViewerState(index, () => {
    const now = latest.value;
    const item = now.p.items[now.index];
    if (!item || item.isCustom) return null;
    return sizes.get(item.id) ?? (item.width && item.height ? { width: item.width, height: item.height } : null);
  }));
  const { zoom, position, pull, area } = viewer;
  const item = items[index];

  DisposableEffect(index, () => {
    zoom.reset();
    // Next to each other they slide, and anything further away is simply there.
    if (Math.abs(position.value - index) > 1) position.snapTo(index);
    else void position.animateTo(index, { animationSpec: PAGE_SPRING });
  });
  const goTo = (to: number) => {
    if (to >= 0 && to < count && to !== index) p.onIndexChange(to);
  };

  Element("div", {
    modifier: Modifier.fillMaxSize().position("relative").css({ display: "flex", "flex-direction": "column" }),
    on: { keydown: (e) => onViewerKey(e, { index, count, goTo, zoom }) },
  }, () => {
    Element("div", {
      modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).background(BLACK)
        .graphicsLayer(() => ({ alpha: Math.max(0.3, 1 - pull.value / 600) })),
      attrs: { "aria-hidden": "true" },
    });
    TopBar(p, item, index, zoom);
    Element("div", {
      modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 })
        .css({ overflow: "hidden", "touch-action": "none", "user-select": "none", "-webkit-user-select": "none", "-webkit-touch-callout": "none" })
        .css({ cursor: zoom.isZoomed ? "grab" : "default" })
        .graphicsLayer(() => ({ translationY: pull.value }))
        .then(onSizeChanged((size) => {
          Object.assign(area, size);
          zoom.reset();
        }))
        .then(pointerInput(viewer, (scope) => listenToViewer(scope, {
          zoom, position, pull,
          index: () => latest.value.index,
          count: () => latest.value.p.items.length,
          goTo: (to) => latest.value.p.onIndexChange(to),
          dismiss: () => latest.value.p.onDismissRequest(),
        }))),
      attrs: { "data-k-viewer-stage": "" },
    }, () => {
      // The neighbours are there already, so a swipe never shows an empty screen.
      for (let i = Math.max(0, index - 1); i <= Math.min(count - 1, index + 1); i++) {
        const at = i;
        key(items[at].id, () => Page(p, items[at], at, at === index, position, zoom, sizes));
      }
    });
    if (count > 1) {
      SideButton("left", labels.previous, index > 0, () => goTo(index - 1));
      SideButton("right", labels.next, index < count - 1, () => goTo(index + 1));
    }
    BottomBar(p, item, index, goTo);
    Announcement(`${labels.position(index + 1, count)}${item.contentDescription && `. ${item.contentDescription}`}`, index);
  });
};

const Page = <T extends ViewerItem>(
  p: ImageViewerProps<T>, item: T, at: number, isCurrent: boolean, position: Animatable, zoom: ViewerZoom, sizes: Map<ViewerItem["id"], ImageSize>,
): void => {
  Box({
    // One row as high as the screen. By default a row grows with its content, and a tall picture would stick out.
    modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).css({ "grid-template": '"stack" minmax(0, 1fr) / minmax(0, 1fr)' })
      // A little space between two pictures while they move.
      .graphicsLayer(() => ({ translationX: `calc(${(at - position.value) * 100}% + ${(at - position.value) * 24}px)` })).attr("inert", !isCurrent),
    contentAlignment: Alignment.Center,
  }, () => {
    if (item.isCustom) CustomPage(p, item, isCurrent);
    else Picture(p.labels, item, isCurrent, zoom, (size) => sizes.set(item.id, size), p.pictureModifier && (() => p.pictureModifier!(item, isCurrent)));
  });
};

const CustomPage = <T extends ViewerItem>(p: ImageViewerProps<T>, item: T, isCurrent: boolean): void => {
  Element("div", {
    modifier: Modifier.css({ "max-width": "100%", "max-height": "100%", "touch-action": "auto" }),
    // A video has its own controls to drag. The space around it still swipes.
    on: { pointerdown: (e) => e.stopPropagation(), wheel: (e) => e.stopPropagation() },
  }, () => p.customItem?.(item, isCurrent));
};

const Picture = (
  labels: ImageViewerLabels, item: ViewerItem, isCurrent: boolean, zoom: ViewerZoom, onSize: (size: ImageSize) => void, extra?: () => ModifierChain | undefined,
): void => {
  const status = remember(item.src, () => mutableStateOf<"loading" | "ready" | "failed">("loading"));
  const isSlow = rememberDelayedVisible(status.value === "loading").value;
  if (status.value === "failed") {
    Text(labels.failed, { textAlign: "center", modifier: Modifier.padding(24) });
    return;
  }
  Element("img", {
    modifier: Modifier.fillMaxSize().css({ "object-fit": "scale-down" }).graphicsLayer(() => {
      if (!isCurrent) return {};
      const { scale, x, y } = zoom.view;
      return { translationX: x, translationY: y, scaleX: scale, scaleY: scale };
    }).then(extra?.()),
    attrs: { src: item.src, alt: item.contentDescription, draggable: "false", decoding: "async", fetchpriority: isCurrent ? "high" : "low" },
    on: {
      load: (e) => {
        const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
        if (width && height) onSize({ width, height });
        status.value = "ready";
      },
      error: () => { status.value = "failed"; },
    },
  });
  if (isSlow) CircularProgressIndicator({ label: labels.loading, size: 40, modifier: Modifier.css({ "pointer-events": "none" }) });
};

const SHADE = "rgb(0 0 0 / 0.55)";
const roundButton = Modifier.color(WHITE).background(SHADE).borderRadius(Shapes.full).css({ "flex-shrink": "0" })
  .hover((m) => m.background("rgb(70 70 70 / 0.85)")).focus((m) => m.css({ "outline-color": WHITE }));

const ICONS = {
  close: "M6 6l12 12M18 6L6 18", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6", download: ["M12 4v12", "M7 11l5 5 5-5", "M4 20h16"],
  zoomIn: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-4-4", "M11 8v6M8 11h6"], zoomOut: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-4-4", "M8 11h6"],
};

const TopBar = <T extends ViewerItem>(p: ImageViewerProps<T>, item: T, index: number, zoom: ViewerZoom): void => {
  const { labels } = p;
  Row({
    modifier: Modifier.fillMaxWidth().position("relative").zIndex(2).css({ gap: "8px", "pointer-events": "none" })
      .padding({ top: "max(12px, env(safe-area-inset-top))", left: "max(12px, env(safe-area-inset-left))", right: "max(12px, env(safe-area-inset-right))" }),
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    // First, so it is where the focus starts.
    IconButton({ contentDescription: labels.close, onClick: p.onDismissRequest, modifier: controls }, () => Icon(ICONS.close));
    if (p.items.length > 1) {
      Text(labels.position(index + 1, p.items.length), {
        style: Typography.label, modifier: Modifier.background(SHADE).borderRadius(Shapes.full).padding({ horizontal: 12, vertical: 4 }).css({ "font-variant-numeric": "tabular-nums" }),
      });
    }
    Row({ modifier: Modifier.css({ "margin-inline-start": "auto", "pointer-events": "auto" }), horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      p.actions?.(item);
      if (!item.isCustom) {
        IconButton({ contentDescription: zoom.isZoomed ? labels.zoomOut : labels.zoomIn, onClick: () => zoom.toggle(), modifier: roundButton }, () =>
          Icon(zoom.isZoomed ? ICONS.zoomOut : ICONS.zoomIn));
      }
      if (labels.download) {
        IconButton({
          contentDescription: labels.download, modifier: roundButton,
          onClick: () => (p.onDownload ? p.onDownload(item) : void downloadPicture(item.src, item.fileName)),
        }, () => Icon(ICONS.download));
      }
    });
  });
};
const controls = roundButton.css({ "pointer-events": "auto" });

/** Stays in place at the first and last picture, because a button that goes away takes the focus with it. */
const SideButton = (side: "left" | "right", label: string, enabled: boolean, onClick: () => void): void => {
  IconButton({
    contentDescription: label, onClick,
    modifier: roundButton.position("absolute", { top: "calc(50% - 22px)", [side]: 12 }).zIndex(2).alpha(enabled ? 1 : 0.25).attr("aria-disabled", String(!enabled)),
  }, () => Icon(ICONS[side]));
};

const BottomBar = <T extends ViewerItem>(p: ImageViewerProps<T>, item: T, index: number, goTo: (index: number) => void): void => {
  const hasThumbnails = p.thumbnails && p.items.length > 1;
  if (!item.caption && !hasThumbnails) return;
  Column({
    modifier: Modifier.fillMaxWidth().zIndex(2).css({ "margin-top": "auto", position: "relative", "pointer-events": "none" })
      .background("linear-gradient(transparent, rgb(0 0 0 / 0.75) 40%)")
      .padding({ top: 40, horizontal: 16, bottom: "max(16px, env(safe-area-inset-bottom))" }),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    if (item.caption) {
      Text(item.caption, {
        as: "p", textAlign: "center", style: Typography.body,
        // Long ones scroll, so they never cover the whole picture.
        modifier: Modifier.widthIn({ max: 720 }).heightIn({ max: "30dvh" }).verticalScroll().css({ "pointer-events": "auto" }),
      });
    }
    if (hasThumbnails) Thumbnails(p.items, index, p.labels, goTo);
  });
};

const Thumbnails = (items: readonly ViewerItem[], index: number, labels: ImageViewerLabels, goTo: (index: number) => void): void => {
  const row = rememberElementRef();
  Row({
    modifier: Modifier.ref(row).widthIn({ max: "100%" }).horizontalScroll().padding(4).css({ gap: "8px", "pointer-events": "auto" }),
  }, () => {
    items.forEach((item, i) => key(item.id, () => {
      Element("button", {
        modifier: Modifier.size(56).padding(0).clip(Shapes.small).background(SHADE).css({ "flex-shrink": "0", cursor: "pointer", border: "0", outline: i === index ? `2px solid ${WHITE}` : "none" })
          .alpha(i === index ? 1 : 0.6).focus((m) => m.css({ outline: `3px solid ${WHITE}` })),
        attrs: { type: "button", "aria-label": [labels.position(i + 1, items.length), item.contentDescription].filter(Boolean).join(". "), "aria-current": i === index ? "true" : null },
        on: { click: () => goTo(i) },
      }, () => {
        if (!item.isCustom || item.thumbnailSrc) {
          Element("img", {
            modifier: Modifier.fillMaxSize().css({ "object-fit": "cover" }), attrs: { src: item.thumbnailSrc ?? item.src, alt: "", loading: "lazy", decoding: "async" },
          });
        } else Text(i + 1, { style: Typography.label });
      });
    }));
  });
  DisposableEffect(index, () => {
    row.current?.children[index]?.scrollIntoView?.({ block: "nearest", inline: "center" });
  });
};

interface KeyTargets {
  index: number;
  count: number;
  goTo: (index: number) => void;
  zoom: ViewerZoom;
}
const PAN_STEP = 80;
const PANS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: PAN_STEP, y: 0 }, ArrowRight: { x: -PAN_STEP, y: 0 }, ArrowUp: { x: 0, y: PAN_STEP }, ArrowDown: { x: 0, y: -PAN_STEP },
};

const onViewerKey = (e: KeyboardEvent, { index, count, goTo, zoom }: KeyTargets): void => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  // A video or a slider in there uses the same keys.
  if ((e.target as Element).closest("video,audio,input,textarea,select,[role=slider],[contenteditable]")) return;
  const page = { PageUp: index - 1, PageDown: index + 1, Home: 0, End: count - 1, ...(!zoom.isZoomed && { ArrowLeft: index - 1, ArrowRight: index + 1 }) }[e.key];
  if (page !== undefined) goTo(page);
  else if (zoom.isZoomed && PANS[e.key]) zoom.panBy(PANS[e.key]);
  else if (e.key === "+" || e.key === "=") zoom.animateBy(1.5);
  else if (e.key === "-") zoom.animateBy(1 / 1.5);
  else if (e.key === "0") zoom.reset();
  else return;
  e.preventDefault();
};
