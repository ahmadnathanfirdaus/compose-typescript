import { forcedShape } from "../../style/forced-colors.ts";
import { prefersReducedMotion } from "../../animation/reduced-motion.ts";
import { key } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { derivedStateOf, mutableStateOf } from "../../runtime/state.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { Colors, Motion, Shapes, Typography } from "../../style/theme.ts";
import { IconButton } from "../button/button.ts";
import { Element, type WithModifier } from "../element.ts";
import { Column, Row } from "../layout/flex.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import type { CarouselVariant } from "./carousel-layout.ts";
import { rememberCarouselState, type CarouselState } from "./carousel-state.ts";

export interface CarouselAutoplay {
  /** How long an item stays. Defaults to 5000. */
  intervalMillis?: number;
  /** Names of the button that people need to stop it. */
  pauseLabel: string;
  playLabel: string;
}

export interface CarouselProps<T> extends WithModifier {
  label: string;
  items: T[];
  itemKey: (item: T) => string | number;
  /** The default is "uncontained". In "multi-browse" and "hero" the items are cut to size, so give them content that fills them. */
  variant?: CarouselVariant;
  /** For "multi-browse" this is about how wide a large item gets. "hero" and "full-screen" do not need it. */
  itemWidth?: Size;
  gap?: Size;
  /** Corners in "multi-browse" and "hero". */
  itemShape?: Size;
  previousLabel: string;
  nextLabel: string;
  /** false leaves out the buttons, when the page has its own. */
  controls?: boolean;
  state?: CarouselState;
  /** Shows a dot for every place, named by this: "Photo 2 of 5". With many items it shows the numbers instead. */
  indicatorLabel?: (position: number, count: number) => string;
  /**
   * Goes on by itself. It waits while the pointer or the focus is on the items and while the tab is hidden, and it does
   * not start with reduced motion on.
   */
  autoplay?: CarouselAutoplay;
  /** Draws items only once they are near. For many or heavy items; those further away are not in the exported HTML. */
  lazy?: boolean;
}

const useCarouselCss = widgetCss("carousel", [`[data-k-carousel-arrow]:dir(rtl){scale:-1 1}`]);
/** More than this do not fit next to the buttons on a phone. */
const MAX_DOTS = 6;
/** How many items to the left and right are drawn with `lazy`. */
const REACH = 5;

const isContained = (variant: CarouselVariant): boolean => variant === "multi-browse" || variant === "hero";

const slotOf = (variant: CarouselVariant, itemWidth: Size): ModifierChain => {
  if (variant === "full-screen") return Modifier.css({ flex: "0 0 100%", "scroll-snap-align": "start", "scroll-snap-stop": "always" });
  const width = `min(100%, ${px(itemWidth)})`;
  return Modifier.css({ flex: `0 0 ${isContained(variant) ? `var(--k-carousel-item, ${width})` : width}`, "scroll-snap-align": "start" });
};

/**
 * Items in a row to swipe through. It is a scrolling list with places to stop, so it works without JavaScript.
 * With the keyboard: the arrow keys, Home, and End.
 */
export const Carousel = <T>(p: CarouselProps<T>, item: (item: T) => void): void => {
  useCarouselCss();
  const own = rememberCarouselState();
  const { state = own, variant = "uncontained", itemWidth = isContained(variant) ? 240 : 320, items, autoplay } = p;
  const gap = p.gap ?? (variant === "full-screen" ? 0 : isContained(variant) ? 8 : 16);
  const track = rememberElementRef();
  const latest = rememberUpdatedState({ variant, gap, itemWidth, itemShape: px(p.itemShape ?? Shapes.extraLarge) });
  const slot = slotOf(variant, itemWidth);

  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Element("ul", {
      ref: track,
      modifier: Modifier.fillMaxWidth()
        .css({ display: "flex", gap: px(gap), "overflow-x": "auto", "scroll-snap-type": "x mandatory", "scrollbar-width": variant === "uncontained" ? "thin" : "none" })
        .css(isContained(variant) ? { "padding-inline-end": "var(--k-carousel-end, 0px)" } : {})
        .attach({ name: "carousel", key: state, value: latest, setup: (element, read) => state.attach(element, () => read().value) }),
      attrs: { "aria-label": p.label, tabindex: 0 },
      on: { keydown: (e) => onCarouselKey(e, state) },
    }, () => {
      items.forEach((it, index) => key(p.itemKey(it), () => Element("li", { modifier: slot }, () => {
        const content = () => (p.lazy ? NearbyItem(state, index, () => item(it)) : item(it));
        if (!isContained(variant)) return content();
        Element("div", { modifier: Modifier.fillMaxSize().css({ "will-change": "transform" }), attrs: { "data-k-carousel-item": "" } }, content);
      })));
    });
    if (p.controls !== false || p.indicatorLabel || autoplay) Controls(p, state);
  });
  DisposableEffect(variant, px(gap), px(itemWidth), items.map(p.itemKey).join("\n"), () => state.measure());
};

const onCarouselKey = (e: KeyboardEvent, state: CarouselState): void => {
  if (e.target !== e.currentTarget || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const isRtl = getComputedStyle(e.currentTarget as HTMLElement).direction === "rtl";
  const step = { ArrowRight: isRtl ? -1 : 1, ArrowLeft: isRtl ? 1 : -1, Home: -Infinity, End: Infinity }[e.key];
  if (!step) return;
  e.preventDefault();
  state.scrollToItem(state.currentItem + step);
};

/** What was near once stays, so nothing disappears while swiping back. */
const NearbyItem = (state: CarouselState, index: number, content: () => void): void => {
  const seen = remember(() => ({ value: false }));
  const isNear = remember(state, index, () => derivedStateOf(() => Math.abs(state.currentItem - index) <= REACH));
  seen.value ||= isNear.value;
  if (seen.value) content();
};

const Controls = <T>(p: CarouselProps<T>, state: CarouselState): void => {
  const { controls = true, autoplay, indicatorLabel } = p;
  Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(4), verticalAlignment: Alignment.CenterVertically }, () => {
    if (controls) {
      IconButton({ contentDescription: p.previousLabel, onClick: state.previous }, () => Icon("M15 6l-6 6 6 6", { modifier: flipped }));
      IconButton({ contentDescription: p.nextLabel, onClick: state.next }, () => Icon("M9 6l6 6-6 6", { modifier: flipped }));
    }
    if (autoplay) AutoplayButton(autoplay, state);
    if (indicatorLabel) Indicators(indicatorLabel, state, state.stopCount || p.items.length);
  });
};
const flipped = Modifier.attr("data-k-carousel-arrow", "");

const AutoplayButton = ({ intervalMillis = 5000, pauseLabel, playLabel }: CarouselAutoplay, state: CarouselState): void => {
  const isPlaying = remember(() => mutableStateOf(true));
  const { currentItem } = state;
  DisposableEffect(state, () => { if (prefersReducedMotion()) isPlaying.value = false; });
  // Starts to count again after every move, also after one made by hand.
  DisposableEffect(isPlaying.value, currentItem, intervalMillis, () => {
    if (!isPlaying.value) return;
    const track = state.element;
    const timer = setInterval(() => {
      if (!document.hidden && !track?.matches(":hover, :focus-within, :active")) state.advance();
    }, intervalMillis);
    return () => clearInterval(timer);
  });
  IconButton({
    contentDescription: isPlaying.value ? pauseLabel : playLabel, onClick: () => { isPlaying.value = !isPlaying.value; },
  }, () => Icon(isPlaying.value ? ["M9 6v12", "M15 6v12"] : "M8 5l11 7-11 7z"));
};

const Indicators = (label: (position: number, count: number) => string, state: CarouselState, count: number): void => {
  const { currentItem } = state;
  if (count > MAX_DOTS) {
    Text(`${currentItem + 1} / ${count}`, {
      style: Typography.label, color: Colors.muted, modifier: Modifier.semantics({ role: "img", label: label(currentItem + 1, count) }).css({ "margin-inline-start": "auto", "font-variant-numeric": "tabular-nums" }).padding({ horizontal: 8 }),
    });
    return;
  }
  Row({ modifier: Modifier.css({ "margin-inline-start": "auto" }) }, () => {
    for (let i = 0; i < count; i++) {
      const index = i;
      key(index, () => Element("button", {
        modifier: Modifier.css({ display: "grid", "place-items": "center", border: "0", background: "none", cursor: "pointer", "min-width": "28px", flex: "0 1 44px" }).height(44).padding(0),
        attrs: { type: "button", "aria-label": label(index + 1, count), "aria-current": index === currentItem ? "true" : null },
        on: { click: () => state.scrollToItem(index) },
      }, () => Element("span", {
        modifier: Modifier.height(8).width(index === currentItem ? 20 : 8).borderRadius(Shapes.full).background(index === currentItem ? Colors.primary : Colors.controlOutline).then(forcedShape(index === currentItem ? "fill" : "rest"))
          .transition(`width ${Motion.fast} ${Motion.standard}, background ${Motion.fast}`),
      })));
    }
  });
};
