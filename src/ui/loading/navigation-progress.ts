import { LocalRouter, widgetCss, Modifier, Element, Announcement, rememberDelayedVisible, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";

export interface NavigationProgressLook extends Look<"indicator"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { navigationProgress: NavigationProgressLook }
}

export interface NavigationProgressProps extends WithModifier, NavigationProgressLook {
  /** Read aloud, e.g. "Loading page". */
  label: string;
  /** Defaults to 3 px. */
  height?: number;
  /** The same as `colors.indicator`. */
  color?: string;
  /** Pages that arrive sooner show no line. Defaults to 300 ms. */
  delayMillis?: number;
}

// Nobody knows how long it takes, so the line slows down and never arrives by itself. Once the page is there it is filled and fades.
const useNavigationCss = widgetCss("navigation-progress", [
  `@keyframes k-navigation{from{transform:scaleX(0)}to{transform:scaleX(.92)}}`,
  `[data-k-navigation]{transform-origin:left;transition:opacity var(--ui-motion-medium) linear}[data-k-navigation]:dir(rtl){transform-origin:right}`,
  `[data-k-navigation=done]{opacity:0}`,
  `@media (prefers-reduced-motion:no-preference){[data-k-navigation=loading]{animation:k-navigation 8s cubic-bezier(.1,.7,.2,1) forwards}}`,
]);

/** The line at the top while moving to another page. Put it once in the layout of the app. */
export const NavigationProgress = (props: NavigationProgressProps): void => {
  const p = { ...props, ...lookFor("navigationProgress", props) };
  useNavigationCss();
  const isNavigating = LocalRouter.current.isNavigating.value;
  const visible = rememberDelayedVisible(isNavigating, { delayMillis: p.delayMillis, minVisibleMillis: 200 }).value;
  Announcement(visible ? p.label : "");
  Element("div", {
    modifier: Modifier.position("fixed", { top: 0, left: 0, right: 0 }).zIndex(100).height(p.height ?? 3).background(p.color ?? p.colors?.indicator ?? Colors.primaryText)
      .css({ "pointer-events": "none" }).overrideWith(p.modifier),
    attrs: { "data-k-navigation": visible ? "loading" : "done", ...(visible ? { role: "progressbar", "aria-label": p.label } : { "aria-hidden": "true" }) },
  });
};
