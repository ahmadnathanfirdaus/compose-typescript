import { mix, widgetCss, Modifier, Element, type Size, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes } from "../theme/theme.ts";

export interface SkeletonLook extends Look<"container"> {}
declare module "../look/customize.ts" {
  /** Every skeleton is made of these. */
  interface ComponentLooks { skeleton: SkeletonLook }
}

const useSkeletonCss = widgetCss("skeleton", [
  `@keyframes k-shimmer{from{translate:-100% 0}to{translate:100% 0}}`,
  `[data-k-skeleton]{position:relative;overflow:hidden}`,
  `@media (prefers-reduced-motion:no-preference){[data-k-skeleton]::after{content:"";position:absolute;inset:0;` +
    `background:linear-gradient(90deg,transparent,color-mix(in oklab,var(--ui-colors-onSurface) 8%,transparent),transparent);animation:k-shimmer 1.6s ease-in-out infinite}}`,
  "@media (forced-colors:active){[data-k-skeleton]{border:1px solid GrayText}}",
]);

export interface SkeletonProps extends WithModifier, SkeletonLook {
  width?: Size;
  height?: Size;
}
/** Placeholder shape while content loads. A tint of the text color, so it can be seen on every surface. */
export const Skeleton = (props: SkeletonProps = {}): void => {
  const p = { ...props, ...lookFor("skeleton", props) };
  useSkeletonCss();
  Element("div", {
    modifier: Modifier.width(p.width ?? "100%").height(p.height ?? 16).borderRadius(Shapes.extraSmall).background(p.colors?.container ?? mix(Colors.onSurface, 11, "transparent"))
      .overrideWith(lookModifier(p)).overrideWith(p.modifier),
    attrs: { "aria-hidden": "true", "data-k-skeleton": "" },
  });
};
