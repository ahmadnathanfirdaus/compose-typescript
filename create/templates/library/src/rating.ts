import { BasicRadio, BasicRadioGroup, Icon, Modifier, Row, key, mutableStateOf, remember, type WithModifier } from "compose-typescript";
import { ratingTheme } from "./theme.ts";

const { colors, space } = ratingTheme;
const STAR = "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z";

export interface StarState {
  /** Belongs to the rating, or to the one that a click would give. */
  isOn: boolean;
  isEnabled: boolean;
}
export interface RatingProps extends WithModifier {
  /** What is rated, for screen readers. */
  label: string;
  /** From 1 to `max`, and 0 while nothing is chosen. The app keeps it, and changes it in `onValueChange`. */
  value: number;
  onValueChange: (value: number) => void;
  /** Default: 5 */
  max?: number;
  enabled?: boolean;
  /** Read for each star. Pass your own for a page in another language. */
  describe?: (value: number, max: number) => string;
}

const Star = ({ isOn }: StarState) => {
  Icon(STAR, { size: 28, modifier: Modifier.color(isOn ? colors.star : colors.empty).css({ fill: isOn ? "currentColor" : "none" }) });
};

/**
 * A rating from 1 to `max`, with the mouse, a finger, or the arrow keys. `star` draws something else in place of a star:
 *
 *   Rating({ label: "Your rating", value: stars.value, onValueChange: (value) => (stars.value = value) });
 *   Rating({ ... }, ({ isOn }) => BasicText(isOn ? "●" : "○"));
 */
export const Rating = (p: RatingProps, star: (state: StarState) => void = Star) => {
  const { max = 5, enabled = true, describe = (value, max) => `${value} of ${max}` } = p;
  /** The star under the mouse, or 0. Every Rating has its own. */
  const hovered = remember(() => mutableStateOf(0));
  const shown = (enabled && hovered.value) || p.value;

  BasicRadioGroup({
    label: p.label, value: String(p.value), onValueChange: (value) => p.onValueChange(Number(value)), enabled,
    modifier: Modifier.wrapContentWidth().disabled((m) => m.alpha(0.5)).on("pointerleave", () => (hovered.value = 0)).overrideWith(p.modifier),
  }, () => {
    Row({ wrap: true }, () => {
      for (let i = 1; i <= max; i++) {
        const value = i;
        key(value, () => BasicRadio({
          value: String(value), contentDescription: describe(value, max),
          modifier: Modifier.padding(space.around).borderRadius(space.around)
            .on("pointerenter", (e: PointerEvent) => { if (e.pointerType === "mouse") hovered.value = value; }),
        }, () => star({ isOn: value <= shown, isEnabled: enabled })));
      }
    });
  });
};
