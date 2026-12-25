import { Animatable } from "../../animation/animatable.ts";
import { animatedStyle } from "../../animation/animated-style.ts";
import { spring, Spring } from "../../animation/specs.ts";
import { flushSync, type Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment } from "../../style/arrangement.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Button } from "../button/button.ts";
import { shadowOf } from "../content/elevation.ts";
import { Element, type WithModifier } from "../element.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Box } from "../layout/box.ts";
import { Announcement } from "../loading/announcement.ts";
import { Text } from "../text/text.ts";
import { PULL_THRESHOLD, pullIntent, pullOffset } from "./pull-distance.ts";
import { tick } from "./tick.ts";

export interface PullToRefreshLabels {
  /** Text of the button for the keyboard and the mouse, e.g. "Refresh". */
  refresh: string;
  /** Read aloud when it starts, e.g. "Refreshing". */
  refreshing: string;
  /** Read aloud when it is done, e.g. "Up to date". Silent without it. */
  refreshed?: string;
}

export interface PullToRefreshBoxProps extends WithModifier {
  isRefreshing: boolean;
  /** Start loading here, and set `isRefreshing` for as long as it takes. */
  onRefresh: () => void;
  labels: PullToRefreshLabels;
  state?: PullToRefreshState;
  enabled?: boolean;
  /** How far to pull, in px. */
  threshold?: number;
  /** Your own indicator. It is placed at the top and does not move by itself: read `state.offset` or `state.distanceFraction`. */
  indicator?: (state: PullToRefreshState, isRefreshing: boolean) => void;
  /** "focus" (the default) shows the button once the Tab key gets there. "always" suits pages that are mostly used with a mouse. "none" when the page has its own. */
  button?: "focus" | "always" | "none";
}

const SETTLE = spring({ stiffness: Spring.StiffnessMediumLow, visibilityThreshold: 0.5 });

/** How far the page is pulled down. */
export class PullToRefreshState {
  private readonly position = new Animatable(0);
  private readonly limit = mutableStateOf(PULL_THRESHOLD);
  private readonly pulling = mutableStateOf(false);
  /** In px. Read it in graphicsLayer(() => ...) to follow it without recomposition. */
  get offset(): number { return this.position.value; }
  /** 1 is where letting go refreshes. It can be higher. */
  get distanceFraction(): number { return this.position.value / this.limit.value; }
  get isPulling(): boolean { return this.pulling.value; }

  // Internal, for PullToRefreshBox
  setThreshold(px: number): void { this.limit.value = px; }
  pullTo(distance: number): void {
    const before = this.distanceFraction;
    this.pulling.value = true;
    this.position.snapTo(pullOffset(distance, this.limit.value));
    if (before < 1 && this.distanceFraction >= 1) tick();
  }
  settle(isRefreshing: boolean): void {
    this.pulling.value = false;
    const target = isRefreshing ? this.limit.value : 0;
    if (this.position.targetValue !== target) void this.position.animateTo(target, { animationSpec: SETTLE });
  }
}
export const rememberPullToRefreshState = (): PullToRefreshState => remember(() => new PullToRefreshState());

interface PullSource {
  state: PullToRefreshState;
  isRefreshing: boolean;
  onRefresh: () => void;
}

/** Everything that would have to scroll first is at its top. */
export const isAtTop = (from: Element | null): boolean => {
  for (let e = from; e; e = e.parentElement) if (e.scrollTop > 0) return false;
  return (document.scrollingElement?.scrollTop ?? 0) <= 0;
};

/** A dialog or menu that was written inside the box but is shown above the page. Pulling in there is not about the page. */
const isInLayer = (box: HTMLElement, target: Element): boolean => {
  const layer = target.closest("dialog,[popover]");
  return layer !== null && layer !== box && box.contains(layer);
};

/** The box that scrolls the content, or the page. */
const scrollerOf = (element: HTMLElement): HTMLElement => {
  for (let e: HTMLElement | null = element; e && e !== document.body; e = e.parentElement) {
    if (/^(auto|scroll)$/.test(getComputedStyle(e).overflowY)) return e;
  }
  return document.documentElement;
};

const kept = new WeakMap<HTMLElement, number>();
/** Otherwise the browser reloads the whole page for the same gesture. Several boxes can share one scroller. */
const keepOverscroll = (scroller: HTMLElement): (() => void) => {
  kept.set(scroller, (kept.get(scroller) ?? 0) + 1);
  scroller.style.setProperty("overscroll-behavior-y", "contain");
  return () => {
    const left = kept.get(scroller)! - 1;
    kept.set(scroller, left);
    if (!left) scroller.style.removeProperty("overscroll-behavior-y");
  };
};

const watchPull = (element: HTMLElement, read: () => PullSource): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  const releaseScroller = keepOverscroll(scrollerOf(element));

  let pull: { x: number; y: number; from: number; isPulling: boolean } | null = null;
  const end = (canRefresh: boolean) => {
    const wasPulling = pull?.isPulling;
    pull = null;
    if (!wasPulling) return;
    const { state, isRefreshing, onRefresh } = read();
    if (canRefresh && !isRefreshing && state.distanceFraction >= 1) {
      onRefresh();
      flushSync();
    }
    state.settle(read().isRefreshing);
  };
  // Touch events rather than pointer events: only these can still take a gesture over from the browser.
  element.addEventListener("touchstart", (e) => {
    const [touch] = e.touches;
    end(false);
    const target = e.target as Element;
    if (e.touches.length === 1 && !read().isRefreshing && !isInLayer(element, target) && isAtTop(target)) pull = { x: touch.clientX, y: touch.clientY, from: touch.clientY, isPulling: false };
  }, { signal, passive: true });
  element.addEventListener("touchmove", (e) => {
    if (!pull) return;
    const [touch] = e.touches;
    if (!pull.isPulling) {
      const intent = e.touches.length > 1 || e.defaultPrevented || !e.cancelable ? "scroll" : pullIntent(touch.clientX - pull.x, touch.clientY - pull.y);
      if (intent === "scroll") pull = null;
      if (intent !== "pull" || !pull) return;
      pull.isPulling = true;
      pull.from = touch.clientY;
    }
    if (e.cancelable) e.preventDefault();
    read().state.pullTo(touch.clientY - pull.from);
  }, { signal, passive: false });
  element.addEventListener("touchend", () => end(true), { signal });
  element.addEventListener("touchcancel", () => end(false), { signal });
  return () => {
    controller.abort();
    releaseScroller();
  };
};

const usePullCss = widgetCss("pull-to-refresh", [
  `[data-k-pull-button]{position:absolute;inset-block-start:8px;inset-inline:0;z-index:3;display:grid;justify-items:center;pointer-events:none}`,
  `[data-k-pull-button]>*{pointer-events:auto}`,
  `[data-k-pull-button=focus]:not(:focus-within){opacity:0;clip-path:inset(50%)}[data-k-pull-button=focus]:not(:focus-within)>*{pointer-events:none}`,
]);

/**
 * Lets people pull the content down to load it again, when it is at its top. Around a list that scrolls by itself, or
 * around the content of a page.
 *
 *   PullToRefreshBox({ isRefreshing: vm.isRefreshing.value, onRefresh: () => vm.refresh(), labels }, () => Feed(vm));
 */
export const PullToRefreshBox = (p: PullToRefreshBoxProps, content: Content): void => {
  usePullCss();
  const own = rememberPullToRefreshState();
  const { state = own, isRefreshing, onRefresh, labels, enabled = true, threshold = PULL_THRESHOLD, button = "focus" } = p;
  const latest = rememberUpdatedState<PullSource>({ state, isRefreshing, onRefresh });
  const box = rememberElementRef();
  const wasRefreshing = remember(() => ({ value: false }));
  if (isRefreshing) wasRefreshing.value = true;

  Announcement(isRefreshing ? labels.refreshing : wasRefreshing.value ? labels.refreshed ?? "" : "");
  DisposableEffect(enabled, () => (enabled ? watchPull(box.current!, () => latest.value) : undefined));
  DisposableEffect(state, isRefreshing, threshold, () => {
    state.setThreshold(threshold);
    if (!state.isPulling) state.settle(isRefreshing);
  });

  Element("div", { ref: box, modifier: Modifier.fillMaxWidth().position("relative").css({ "min-height": "0" }).then(p.modifier), attrs: { "aria-busy": isRefreshing ? "true" : null } }, () => {
    if (enabled && button !== "none") {
      Element("div", { attrs: { "data-k-pull-button": button } }, () => {
        // Stays there while loading, so the focus is not lost.
        Button({ variant: "tonal", size: "small", onClick: () => { if (!isRefreshing) onRefresh(); }, modifier: Modifier.attr("aria-disabled", String(isRefreshing)) }, () => Text(labels.refresh));
      });
    }
    if (p.indicator) p.indicator(state, isRefreshing);
    else PullIndicator(state, isRefreshing, labels.refreshing);
    content();
  });
};

const SIZE = 40;
const RING = 2 * Math.PI * 8;

/** A round sheet that comes down from the top with an arrow, and turns into a spinner. */
const PullIndicator = (state: PullToRefreshState, isRefreshing: boolean, label: string): void => {
  const place = remember(state, isRefreshing, () => () => ({
    translationY: state.offset - SIZE - 8, alpha: Math.min(1, state.distanceFraction * 2),
    ...(state.offset > 0 && !isRefreshing && { rotationZ: state.distanceFraction * 180 }),
  }));
  const ring = remember(state, () => () => ({ "stroke-dashoffset": String(RING * (1 - 0.8 * Math.min(1, state.distanceFraction))) }));
  Element("div", {
    // Cuts off the indicator while it is still above the content.
    modifier: Modifier.position("absolute", { top: 0, left: 0, right: 0 }).height("200px").zIndex(2)
      .css({ display: "grid", "justify-items": "center", "align-items": "start", overflow: "clip", "pointer-events": "none" }),
    attrs: { "aria-hidden": isRefreshing ? null : "true" },
  }, () => {
    Box({
      modifier: Modifier.size(SIZE).background(Colors.surface).color(Colors.primary).borderRadius(Shapes.full).shadow(shadowOf(3) ?? "none").graphicsLayer(place),
      contentAlignment: Alignment.Center,
    }, () => {
      if (isRefreshing) return CircularProgressIndicator({ label, size: 22 });
      Element("svg", { attrs: { viewBox: "0 0 24 24", width: 24, height: 24, fill: "none", stroke: "currentColor", "stroke-width": 2.5, "stroke-linecap": "round" } }, () => {
        Element("circle", { modifier: Modifier.then(animatedStyle(ring)), attrs: { cx: 12, cy: 12, r: 8, "stroke-dasharray": RING } });
      });
    });
  });
};
