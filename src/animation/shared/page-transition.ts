import { key, type Content } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import type { State } from "../../runtime/state.ts";
import { LocalRouter, type Router } from "../../router/router.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { fadeIn, fadeOut, slideInHorizontally, slideOutHorizontally, type EnterTransition, type ExitTransition } from "../enter-exit.ts";
import { PresenceAnimator } from "../presence-animator.ts";
import { prefersReducedMotion } from "../reduced-motion.ts";
import { tween } from "../specs.ts";
import type { AnimationSpec } from "../types.ts";
import { boundsOf, type Bounds } from "./geometry.ts";
import { setStyles } from "./top-layer.ts";
import { isInViewTransition } from "./view-transition.ts";

/** "slide" comes in from the end of the line; going back is the reverse. */
export type PageTransitionKind = "none" | "fade" | "slide";
/** 1 to a new page, -1 back in the history. */
export type PageDirection = 1 | -1;

/** How the new page comes in and the old one leaves. `toward` is 1 when the pages move to the left, and -1 to the right. */
export const pageEffects = (kind: PageTransitionKind, toward: 1 | -1): { enter: EnterTransition; exit: ExitTransition } | null => {
  if (kind === "none") return null;
  if (kind === "fade") return { enter: fadeIn(), exit: fadeOut() };
  // The page behind moves less, as if it were further away.
  const [near, far] = toward > 0 ? [0.3, 0.1] : [0.1, 0.3];
  return {
    enter: fadeIn().plus(slideInHorizontally((width) => toward * near * width)),
    exit: fadeOut().plus(slideOutHorizontally((width) => -toward * far * width)),
  };
};

/** Remembers which transition led to which entry, so the way back is the reverse of the way there. */
export class PageHistory {
  private readonly kinds = new Map<number, PageTransitionKind>();
  constructor(private position: number) {}

  next(position: number, chosen: PageTransitionKind | null, usual: PageTransitionKind): { kind: PageTransitionKind; direction: PageDirection } {
    const from = this.position;
    this.position = position;
    if (position < from) return { kind: this.kinds.get(from) ?? usual, direction: -1 };
    const kind = chosen ?? this.kinds.get(position) ?? usual;
    this.kinds.set(position, kind);
    return { kind, direction: 1 };
  }
}

/** Set by a click on a link with its own transition, and used by the page it leads to. */
let chosen: { href: string; kind: PageTransitionKind } | null = null;

/** Goes on a Link and decides how its page comes in: `Modifier.then(pageTransition("slide"))`. Needs a PageTransition in the layout. */
export const pageTransition = (kind: PageTransitionKind): ModifierChain => Modifier.attach<PageTransitionKind>({
  name: "page-transition", value: kind,
  setup: (element, read) => {
    // Before the link itself, which changes the page right away.
    const onClick = () => { chosen = element instanceof HTMLAnchorElement ? { href: element.href, kind: read() } : null; };
    element.addEventListener("click", onClick, { capture: true });
    return () => element.removeEventListener("click", onClick, { capture: true });
  },
});

/** `modifier` is for the box around the page. When the layout had a gap between the parts of a page, give it here. */
export interface PageTransitionProps extends WithModifier {
  /** For every page. Links can choose their own with pageTransition(). The default is "fade". */
  transition?: PageTransitionKind;
  animationSpec?: AnimationSpec;
}

const defaultSpec = tween(240);

interface LeftPage {
  page: HTMLElement;
  bounds: Bounds;
  /** Below 1 when it was still coming in. */
  opacity: string;
}

class PageTransitions {
  private history: PageHistory | null = null;
  private readonly entering = new PresenceAnimator("page");
  private left: LeftPage | null = null;
  private removeOld: (() => void) | null = null;

  constructor(
    private readonly router: Router, private readonly container: { current: HTMLElement | null }, private readonly latest: State<PageTransitionProps>,
  ) {}

  /** Lives as long as one page. */
  readonly watch = (page: HTMLElement): (() => void) => {
    this.history ??= new PageHistory(this.router.historyPosition);
    const { left } = this;
    this.left = null;
    if (left) queueMicrotask(() => this.change(left, page)); // once the router has scrolled
    return () => {
      this.removeOld?.();
      // Still on the page at this point. Once the new page is there, the old one is a picture of itself.
      this.left = { page, bounds: boundsOf(page), opacity: getComputedStyle(page).opacity };
    };
  };

  private change({ page: old, bounds: from, opacity }: LeftPage, page: HTMLElement): void {
    const container = this.container.current;
    const link = chosen?.href === location.href ? chosen.kind : null;
    chosen = null;
    const { transition = "fade", animationSpec = defaultSpec } = this.latest.value;
    const { kind, direction } = this.history!.next(this.router.historyPosition, link, transition);
    if (!container || !page.isConnected || isInViewTransition() || prefersReducedMotion() || typeof page.animate !== "function") return;
    const isRtl = getComputedStyle(container).direction === "rtl";
    const effects = pageEffects(kind, (isRtl ? -direction : direction) as 1 | -1);
    if (!effects) return;

    const around = boundsOf(container);
    // Its place and opacity were read while these were running.
    for (const animation of old.getAnimations?.() ?? []) animation.cancel();
    old.inert = true;
    old.setAttribute("aria-hidden", "true");
    // A second <main>, or an id that is there twice, would confuse links and scripts.
    for (const node of [old, ...old.querySelectorAll("[id]")]) node.removeAttribute("id");
    setStyles(old, {
      position: "absolute", left: `${from.x - around.x}px`, top: `${from.y - around.y}px`, width: `${from.width}px`, height: `${from.height}px`, margin: "0",
      opacity, "pointer-events": "none",
    });
    container.style.setProperty("overflow", "clip");
    container.append(old);
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      this.removeOld = null;
      old.remove();
      container.style.removeProperty("overflow");
    };
    this.removeOld = remove;
    this.entering.enter(page, effects.enter, animationSpec);
    void new PresenceAnimator("page").exit(old, effects.exit, animationSpec).then(remove);
  }
}

/**
 * Animates from one page to the next. Put it around the page in the layout of the app:
 *
 *   createApp({ layout: (page) => Shell(() => PageTransition({ transition: "fade" }, page)), ... });
 *
 * The new page can be used at once; the old one is only a picture that fades or slides away. Elements shared between
 * pages move on their own when a SharedTransitionLayout is around this. Pages change without any effect with reduced
 * motion on.
 */
export const PageTransition = (p: PageTransitionProps, page: Content): void => {
  const router = LocalRouter.current;
  const { path, locale } = router.match;
  const container = rememberElementRef();
  const latest = rememberUpdatedState(p);
  const pages = remember(router, () => new PageTransitions(router, container, latest));
  Element("div", { ref: container, modifier: Modifier.fillMaxWidth().position("relative") }, () => {
    key(`${locale}:${path}`, () => {
      Element("div", {
        modifier: Modifier.css({ display: "flow-root" }).then(p.modifier).attach({ name: "page", value: null, setup: pages.watch }),
      }, page);
    });
  });
};
