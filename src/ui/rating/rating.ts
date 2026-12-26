import { BasicRating, Element, Modifier, widgetCss, type ModifierChain, type RatingMark, type WithModifier } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { asText } from "../theme/color-from-accent.ts";
import { Colors, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";

/** `selected` fills a star, `border` is the line around an empty one, and `label` the name of the group. */
export interface RatingLook extends Pick<Look<"selected" | "border" | "label", "star" | "label">, "textStyle" | "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { rating: RatingLook }
}

export interface RatingProps extends WithModifier, RatingLook {
  /** What is rated, e.g. "Food". */
  label: string;
  /** 0 when nobody has said anything yet. With `onValueChange` it is a whole number, and without it halves are shown too. */
  value: number;
  /** Leave it out to only show a rating. */
  onValueChange?: (value: number) => void;
  max?: number;
  /** Shows only the stars. Screen readers still say the label. */
  hideLabel?: boolean;
  /** Of one star, in px. */
  size?: number;
  /** What screen readers say, e.g. "3.5 of 5". */
  valueText?: (value: number, max: number) => string;
  enabled?: boolean;
  required?: boolean;
  /** Forms send the number under this name. */
  name?: string;
}

const STAR = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z";
const useRatingCss = widgetCss("rating", [
  "[data-k-rating] [data-k-star]{fill:none;stroke:var(--star-line)}[data-k-rating] [data-k-star=on]{fill:var(--star);stroke:var(--star-edge)}",
  // Shows what a press would do: everything up to the star below the pointer.
  "@media (hover:hover){[data-k-rating=input]:hover [data-k-star]{fill:none;stroke:var(--star-line)}" +
    "[data-k-rating=input] label:hover [data-k-star],[data-k-rating=input] label:has(~label:hover) [data-k-star]{fill:var(--star);stroke:var(--star-edge)}}",
  `[data-k-star]{transition:fill ${Motion.fast} ease-out}`,
  "@media (forced-colors:active){[data-k-star]{stroke:CanvasText!important}[data-k-star=on]{fill:Highlight!important;stroke:Highlight!important}}",
]);

const star = (size: number, isOn: boolean, own?: ModifierChain): void => {
  Element("svg", {
    modifier: Modifier.size(size).css({ display: "block", "flex-shrink": "0", "max-width": "none" }).overrideWith(own), attrs: { viewBox: "0 0 24 24", "aria-hidden": "true" },
  }, () => Element("path", { attrs: { d: STAR, "data-k-star": isOn ? "on" : "", "stroke-width": "1.5", "stroke-linejoin": "round" } }));
};
/** A star that is half full is a full one over an empty one. */
const filledStar = (size: number, fill: number, own?: ModifierChain): void => {
  if (fill === 0 || fill === 1) return star(size, fill === 1, own);
  Element("span", { modifier: Modifier.css({ position: "relative", display: "block" }) }, () => {
    star(size, false, own);
    Element("span", { modifier: Modifier.position("absolute").css({ "inset-block": "0", "inset-inline-start": "0", width: `${fill * 100}%`, overflow: "hidden" }) }, () => star(size, true, own));
  });
};

/**
 * Stars, to give a rating or to show one. Giving one is a group of radio buttons, so the arrow keys work and forms send it. An average
 * is rounded to halves; write the exact number next to it.
 */
export const Rating = (props: RatingProps): void => {
  const p = { ...props, ...lookFor("rating", props) };
  const { label, value, onValueChange, max, valueText, name, required, enabled, colors = {}, parts = {}, size = 24 } = p;
  useRatingCss();
  const look = Modifier.css({
    display: "inline-flex", "align-items": "center", gap: "2px",
    "--star": colors.selected ?? Colors.primary, "--star-edge": colors.selected ? asText(colors.selected) : Colors.primaryText, "--star-line": colors.border ?? Colors.controlOutline,
  });
  const draw = ({ fill }: RatingMark) => filledStar(size, fill, parts.star);

  if (!onValueChange) return BasicRating({ label, value, max, valueText, modifier: look.attr("data-k-rating", "").overrideWith(p.modifier) }, draw);
  const off = enabled === false;
  BasicRating({
    label, value, onValueChange, max, valueText, name, required, enabled,
    modifier: Modifier.alpha(off ? 0.5 : 1).overrideWith(p.modifier),
    heading: p.hideLabel ? undefined : () => Element("legend", { modifier: Modifier.css(textCss({ style: { ...Typography.label, ...p.textStyle } })).color(colors.label ?? "inherit").overrideWith(parts.label), text: label }),
    // Without gaps, so the pointer is always on one of them.
    rowModifier: look.css({ gap: "0", "margin-inline": "-2px" }).attr("data-k-rating", off ? "" : "input"),
    itemModifier: Modifier.css({ cursor: off ? "not-allowed" : "pointer", display: "grid", "place-items": "center" }).padding({ horizontal: 2 }).borderRadius(Shapes.extraSmall)
      .heightIn({ min: `max(${Sizes.small}, ${Sizes.touch})` }).widthIn({ min: Sizes.touch }),
    inputModifier: Modifier.css({ cursor: "inherit" }),
  }, draw);
};
