import type { Content } from "../../runtime/composer.ts";
import { plain, usePlainCss } from "./plain.ts";
import { TooltipSurface, type TooltipSurfaceProps } from "./tooltip-surface.ts";

export interface BasicTooltipProps extends TooltipSurfaceProps {}

/**
 * A box without a look that explains the element inside. It shows on hover, keyboard focus, and a long press; Escape
 * hides it. `modifier` is for the box: the element around both has none of its own. People on phones rarely find it, so
 * do not put anything there that they need.
 */
export const BasicTooltip = (p: BasicTooltipProps, content: Content): void => {
  usePlainCss();
  TooltipSurface({ ...p, modifier: plain.then(p.modifier) }, content);
};
