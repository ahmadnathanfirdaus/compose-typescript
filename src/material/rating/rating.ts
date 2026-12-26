import {
  BasicRating, Element, Modifier, mutableStateOf, ratingFill, remember, rememberId, visuallyHidden, widgetCss, type Content, type ModifierChain, type RatingMark, type WithModifier,
} from "../../framework.ts";
import { messageOf, onlyGiven, type ControlMessage } from "../form/control-message.ts";
import { controlModifier } from "../form/form-css.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { FormLabel } from "../form/form-label.ts";
import { STAR, STAR_EMPTY } from "../form/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors, createTransition } from "../theme/theme.ts";

/** `filled` is the color of the stars that count, and `empty` of the others. */
export interface RatingDefaults extends Pick<Look<"filled" | "empty" | "label" | "error" | "helperText", "icon" | "label" | "helperText">, "colors" | "parts" | "textStyle"> {
  /** 18, 24, or 30px. Default: "medium" */
  size?: "small" | "medium" | "large";
  /** How many stars. Default: 5 */
  max?: number;
  /** The smallest step, such as 0.5 for halves. Default: 1, and 0.5 for a rating that is only shown */
  precision?: number;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { rating: RatingDefaults }
}
export interface RatingProps extends WithModifier, RatingDefaults, ControlMessage {
  /** What is rated, e.g. "Food". */
  label: string;
  /** Only screen readers get to know the label. */
  hiddenLabel?: boolean;
  /** 0 when nobody has said anything yet. */
  value: number;
  /** Leave it out to only show a rating. */
  onValueChange?: (value: number) => void;
  /** What a press would choose now, and null when the mouse is not over it. For words next to it. */
  onHoverChange?: (value: number | null) => void;
  /** Pressing the chosen star again takes the rating back: `onValueChange` gets 0. Default: true, unless it is required */
  clearable?: boolean;
  /** Instead of a star. */
  icon?: Content;
  /** Instead of a star that does not count. */
  emptyIcon?: Content;
  /** What screen readers say, e.g. "3.5 of 5". */
  valueText?: (value: number, max: number) => string;
  /** false switches it off. Default: true */
  enabled?: boolean;
  /** Somebody has to choose a star. The label gets another one. */
  required?: boolean;
  /** Forms send the number under this name. */
  name?: string;
}

/** The star that the keyboard is on is a little larger too. */
const useStarCss = widgetCss("material-rating", ["label:has(:focus-visible)>[data-m-star]{scale:1.2}"]);
const SIZES = { small: "1.125rem", medium: "1.5rem", large: "1.875rem" };

/**
 * Stars, to give a rating or to show one. Giving one is a group of radio buttons, so the arrow keys work and forms send it:
 *
 *   Rating({ label: "Food", ...form.field("food") });
 *   Rating({ label: "Average", value: 4.4, precision: 0.1 });
 */
export const Rating = (props: RatingProps): void => {
  useStarCss();
  const p: RatingProps = { ...props, ...lookFor("rating", props) };
  const { label, value, onValueChange, max, valueText, name, required, size = "medium", colors = {}, parts = {} } = p;
  const step = p.precision ?? (onValueChange ? 1 : 0.5);
  const enabled = isEnabledHere(p.enabled);
  const hovered = remember(() => mutableStateOf<number | null>(null));
  const over = enabled ? hovered.value : null;

  const icon = (isFilled: boolean) => {
    const color = isFilled ? colors.filled ?? Colors.rating : colors.empty ?? Colors.actionDisabled;
    Element("span", { modifier: Modifier.css({ display: "flex" }).color(color).overrideWith(parts.icon) }, (isFilled ? p.icon : p.emptyIcon) ?? (() => SvgIcon(isFilled ? STAR : STAR_EMPTY, { modifier: Modifier.css({ "max-width": "none" }) })));
  };
  const draw = ({ place, fill }: RatingMark) => {
    const shown = over === null ? fill : ratingFill(over, place, step);
    // The star below the pointer is a little larger.
    const isActive = over !== null && Math.ceil(over) === place;
    let m = Modifier.position("relative").css({ display: "flex", "pointer-events": "none" }).transition(createTransition("scale", { duration: "shortest" })).attr("data-m-star", "");
    if (isActive) m = m.css({ scale: "1.2" });
    Element("span", { modifier: m }, () => {
      icon(shown === 1);
      // A star that is partly full is a full one over an empty one.
      if (shown > 0 && shown < 1) Element("span", { modifier: Modifier.position("absolute").css({ "inset-block": "0", "inset-inline-start": "0", width: `${shown * 100}%`, overflow: "hidden" }) }, () => icon(true));
    });
  };
  const row = Modifier.css({ display: "inline-flex", width: "min-content", [ICON_SIZE]: SIZES[size] });
  const off = (m: ModifierChain) => (enabled ? m : m.alpha(0.38).css({ "pointer-events": "none" }));

  if (!onValueChange) return BasicRating({ label, value, max, step, valueText, modifier: off(row).css({ "vertical-align": "middle" }).overrideWith(p.modifier) }, draw);
  const messageId = rememberId("message");
  const message = messageOf(p);
  const isInvalid = Boolean(p.error);
  const given = onlyGiven({ content: colors.label, error: colors.error });
  const rating = (modifier: ModifierChain) => BasicRating({
    label, value, onValueChange, max, step, valueText, name, required, enabled, clearable: p.clearable ?? !required, modifier,
    onHoverChange: (next) => { hovered.value = next; p.onHoverChange?.(next); },
    heading: () => FormLabel(label, { as: "legend", required, invalid: isInvalid, enabled, textStyle: p.textStyle, colors: given, modifier: (p.hiddenLabel ? visuallyHidden : Modifier).overrideWith(parts.label) }),
    rowModifier: off(row),
    itemModifier: Modifier.css({ display: "inline-flex", cursor: enabled ? "pointer" : "default", "border-radius": "2px" }), inputModifier: Modifier.css({ cursor: "inherit" }),
  }, draw);
  // It depends on the property and not on the mistake, or the stars would be made again with the first one, and lose the focus.
  const frame = controlModifier({ isInvalid, isEnabled: enabled, colors: { error: colors.error } }).css({ display: "inline-flex", "flex-direction": "column", "vertical-align": "middle" });
  if (p.error === undefined && !p.helperText) return rating(frame.overrideWith(p.modifier));
  Element("div", { modifier: Modifier.css({ display: "inline-flex", "flex-direction": "column", "vertical-align": "top" }).overrideWith(p.modifier) }, () => {
    rating(frame.attrs({ "aria-describedby": message ? messageId : undefined, ...(isInvalid && { role: "radiogroup", "aria-invalid": "true" }) }));
    FormHelperText(message, {
      field: { id: null, labelId: null, messageId }, invalid: isInvalid, enabled, animationSpec: p.animationSpec, modifier: parts.helperText, colors: onlyGiven({ content: colors.helperText, error: colors.error }),
    });
  });
};
