import { Element, Modifier, px, widgetCss, type Content, type Size, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { Colors, Shape } from "../theme/theme.ts";
import { lightDark } from "../theme/tones.ts";

export interface SkeletonDefaults extends Look<"container"> {
  /** "text" is as high as a line of the text around it. Default: "text" */
  variant?: "text" | "circular" | "rectangular" | "rounded";
  /** false for none. Nothing moves for people who asked for less motion. Default: "pulse" */
  animation?: "pulse" | "wave" | false;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { skeleton: SkeletonDefaults }
}
export interface SkeletonProps extends WithModifier, SkeletonDefaults {
  /** Default: all there is */
  width?: Size;
  /** Default: a line of text */
  height?: Size;
}

const SKELETON = "data-m-skeleton";
const useSkeletonCss = widgetCss("material-skeleton", [
  "@keyframes m-pulse{50%{opacity:.4}}",
  "@keyframes m-wave{0%{translate:-100%}50%,to{translate:100%}}",
  `[${SKELETON}=text]:empty::before{content:"\\00a0"}[${SKELETON}]>*{visibility:hidden}`,
  `@media (prefers-reduced-motion:no-preference){[${SKELETON}-moves=pulse]{animation:m-pulse 2s ease-in-out .5s infinite}` +
    `[${SKELETON}-moves=wave]::after{content:"";position:absolute;inset:0;translate:-100%;background:linear-gradient(90deg,transparent,${Colors.actionHover},transparent);animation:m-wave 2s linear .5s infinite}}`,
]);

/**
 * Stands in for something that is on its way: `Skeleton({ variant: "circular", width: 40, height: 40 })`. With content it is as large as
 * that, which nobody sees or hears. Say once for the whole part of the page that it is loading, for example with `aria-busy`.
 */
export const Skeleton = (props: SkeletonProps = {}, content?: Content): void => {
  const p = { ...props, ...lookFor("skeleton", props) };
  const { variant = "text", animation = "pulse", width, height } = p;
  useSkeletonCss();
  let m = Modifier.css({ display: "block", "background-color": p.colors?.container ?? lightDark("rgb(0 0 0/.11)", "rgb(255 255 255/.13)") }).height(content ? "auto" : "1.2em").then(forcedEdge())
    .attrs({ [SKELETON]: variant, [`${SKELETON}-moves`]: animation || undefined });
  if (variant === "text") m = m.css({ height: "auto", scale: "1 0.6", "transform-origin": "0 55%", "border-radius": `${Shape.borderRadius} / calc(${Shape.borderRadius} / 0.6)` });
  if (variant === "circular") m = m.borderRadius("50%");
  if (variant === "rounded") m = m.borderRadius(Shape.borderRadius);
  // Safari cuts off what moves only with a mask.
  if (animation === "wave") m = m.css({ position: "relative", overflow: "hidden", "mask-image": "radial-gradient(rgb(0 0 0/1),rgb(0 0 0/1))" });
  if (content && width === undefined) m = m.css({ "max-width": "fit-content" });
  if (width !== undefined) m = m.width(px(width));
  if (height !== undefined) m = m.height(px(height));
  Element(content ? "div" : "span", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier), attrs: { "aria-hidden": "true", inert: content !== undefined } }, content);
};
