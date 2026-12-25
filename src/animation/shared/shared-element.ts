import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { LocalContentVisible } from "../content-visible.ts";
import type { AnimationSpec } from "../types.ts";
import type { SharedContent, SharedResize } from "./shared-flight.ts";
import { LocalSharedTransitionScope } from "./local-scope.ts";
import { SharedTransitionScope, type SharedKey } from "./shared-transition-scope.ts";
import { useViewTransitionCss } from "./view-transition.ts";

export interface SharedTransitionLayoutProps {
  /** For every shared element inside that has none of its own. */
  animationSpec?: AnimationSpec;
}
interface SharedTransitionLayoutWidget {
  (props: SharedTransitionLayoutProps, content: (scope: SharedTransitionScope) => void): void;
  (content: (scope: SharedTransitionScope) => void): void;
}

/**
 * Around everything that shares elements: a list and its detail, or in the layout of the app around all pages. It adds
 * no element of its own.
 *
 *   SharedTransitionLayout(() => {
 *     AnimatedContent(selected.value, (photo) => { if (photo) Detail(photo); else Photos(); });
 *   });
 */
export const SharedTransitionLayout: SharedTransitionLayoutWidget = (
  a: SharedTransitionLayoutProps | ((scope: SharedTransitionScope) => void), b?: (scope: SharedTransitionScope) => void,
): void => {
  useViewTransitionCss();
  const [props, content] = typeof a === "function" ? [{}, a] : [a, b!];
  const latest = rememberUpdatedState<SharedTransitionLayoutProps>(props);
  const scope = remember(() => new SharedTransitionScope(latest));
  DisposableEffect(scope, () => () => scope.dispose());
  CompositionLocalProvider([LocalSharedTransitionScope.provides(scope)], (() => content(scope)) as Content);
};

export interface SharedElementOptions {
  /** The same on both sides, and only once on each, e.g. `photo-${id}`. */
  key: SharedKey;
  /**
   * For content that stays on the page while its other half is shown on top of it, such as a grid below a viewer:
   * `visible: !isOpen`. While false, its room stays empty. Inside AnimatedContent and AnimatedVisibility this is known.
   */
  visible?: boolean;
  animationSpec?: AnimationSpec;
  /** Which one is on top, when several move at once. */
  zIndex?: number;
}
export interface SharedBoundsOptions extends SharedElementOptions {
  /** "scale" keeps the lines of a text as they are; "remeasure" lays the content out again while the size changes. */
  resize?: SharedResize;
}

interface Attached extends SharedBoundsOptions {
  content: SharedContent;
  scope: SharedTransitionScope;
}

const attach = (options: SharedBoundsOptions, content: SharedContent): ModifierChain => {
  const scope = LocalSharedTransitionScope.current;
  const visible = (options.visible ?? true) && LocalContentVisible.current;
  if (!scope) return Modifier;
  return (visible ? Modifier : Modifier.style({ visibility: "hidden" })).attach<Attached>({
    name: "shared-element", key: visible ? `${typeof options.key}:${options.key}` : null, value: { ...options, visible, content, scope },
    setup: (element, read) => {
      const { key, visible: isVisible, scope: owner } = read();
      if (!isVisible) return;
      const member = { element, read };
      owner.arrive(key, member);
      return () => owner.depart(key, member);
    },
  });
};

/**
 * The same thing in two places, such as a small and a large version of a photo. When one leaves and the other one
 * arrives, it moves from the old place to the new one, with its size and corners. Call it while composing.
 *
 *   Image({ src, contentDescription, modifier: Modifier.clip(8).then(sharedElement({ key: `photo-${id}` })) });
 *
 * It works within a page and between pages, is turned around when someone goes back halfway, and never blocks a click.
 * Without a SharedTransitionLayout around it, or with reduced motion on, things simply change place.
 */
export const sharedElement = (options: SharedElementOptions): ModifierChain => attach(options, "same");

/** Like sharedElement(), for a container whose content differs, such as a card that becomes a page. The contents fade. */
export const sharedBounds = (options: SharedBoundsOptions): ModifierChain => attach(options, "different");
