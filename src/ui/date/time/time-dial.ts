import { Modifier, Element } from "../../../framework.ts";
import { forcedShape, textCss } from "../../../building-blocks/index.ts";
import { BasicTimeDial, dialHandLine, type DialHand } from "../../../date/index.ts";
import { edgeOf, readableOn } from "../../theme/color-from-accent.ts";
import { sunken } from "../../look/relief.ts";
import { Colors, Sizes, Typography } from "../../theme/theme.ts";
import type { TimePickerLook } from "./time-picker.ts";

const HAND = 44;
const centeredOn = Modifier.position("absolute").css({ translate: "-50% -50%", "pointer-events": "none" });
const number = Modifier.css({ "font-variant-numeric": "tabular-nums" });

/** The clock of Compose. */
export const TimeDial = (look: TimePickerLook): void => {
  const { colors = {}, parts = {} } = look;
  const onHandle = colors.handle ? readableOn(colors.handle) : Colors.onPrimary;
  BasicTimeDial({
    modifier: sunken(colors.track, "50%").border(1, colors.border ?? Colors.controlOutline).overrideWith(parts.dial),
    hand: (hand) => Hand(hand, look),
    numberModifier: ({ isSelected, isInner }) => number.css(textCss({ style: isInner ? Typography.bodySmall : Typography.body })).css({ "font-weight": isSelected ? "600" : "400" })
      .color(isSelected ? onHandle : isInner ? Colors.muted : colors.content ?? Colors.onSurface).overrideWith(parts.number),
  });
};

/** The end of the hand is a key without the way down, because it is dragged and not pressed. */
const Hand = (hand: DialHand, { colors = {}, parts = {} }: TimePickerLook): void => {
  const color = colors.handle ?? Colors.primary;
  Element("span", { modifier: dialHandLine(hand, 2).background(color).then(forcedShape("fill")) });
  Element("span", { modifier: centeredOn.size(8).borderRadius("50%").background(color).then(forcedShape("fill")).css({ left: "50%", top: "50%" }) });
  Element("span", {
    modifier: centeredOn.size(HAND).borderRadius("50%").background(color).shadow(`0 ${Sizes.edge} 0 ${colors.handle ? edgeOf(color) : Colors.primaryEdge}`).then(forcedShape("fill"))
      .css({ display: "grid", "place-items": "center" }).style({ left: hand.left, top: hand.top }).overrideWith(parts.handle),
  }, () => {
    // Between two numbers there is nothing to read, so a dot shows the exact place.
    if (hand.isBetween) Element("span", { modifier: Modifier.size(4).borderRadius("50%").background(colors.handle ? readableOn(color) : Colors.onPrimary) });
  });
};
