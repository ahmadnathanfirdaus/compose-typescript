import { LocalRouter } from "../../router/router.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Announcement } from "./announcement.ts";
import { rememberDelayedVisible } from "./delayed-visible.ts";

export interface NavigationProgressProps extends WithModifier {
  /** Read aloud, e.g. "Loading page". */
  label: string;
  /** Defaults to 3 px. */
  height?: number;
  color?: string;
  /** Pages that arrive sooner show no line. Defaults to 300 ms. */
  delayMillis?: number;
}

// Nobody knows how long it takes, so the line slows down and never arrives by itself. Once the page is there it is filled and fades.
const useNavigationCss = widgetCss("navigation-progress", [
  `@keyframes k-navigation{from{transform:scaleX(0)}to{transform:scaleX(.92)}}`,
  `[data-k-navigation]{transform-origin:left;transition:opacity var(--k-motion-medium) linear}[data-k-navigation]:dir(rtl){transform-origin:right}`,
  `[data-k-navigation=done]{opacity:0}`,
  `@media (prefers-reduced-motion:no-preference){[data-k-navigation=loading]{animation:k-navigation 8s cubic-bezier(.1,.7,.2,1) forwards}}`,
]);

/** The line at the top while moving to another page. Put it once in the layout of the app. */
export const NavigationProgress = (p: NavigationProgressProps): void => {
  useNavigationCss();
  const isNavigating = LocalRouter.current.isNavigating.value;
  const visible = rememberDelayedVisible(isNavigating, { delayMillis: p.delayMillis, minVisibleMillis: 200 }).value;
  Announcement(visible ? p.label : "");
  Element("div", {
    modifier: Modifier.position("fixed", { top: 0, left: 0, right: 0 }).zIndex(100).height(p.height ?? 3).background(p.color ?? Colors.primary)
      .css({ "pointer-events": "none" }).then(p.modifier),
    attrs: { "data-k-navigation": visible ? "loading" : "done", ...(visible ? { role: "progressbar", "aria-label": p.label } : { "aria-hidden": "true" }) },
  });
};
