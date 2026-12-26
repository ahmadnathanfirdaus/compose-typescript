import { Element, Modifier, type Content } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { createTransition } from "../theme/theme.ts";

export interface CardActionAreaDefaults extends Look<"container" | "content", "focusHighlight">, WithRipple {}
declare module "../look/customize.ts" {
  interface MaterialComponents { cardActionArea: CardActionAreaDefaults }
}
export interface CardActionAreaProps extends PressableProps, CardActionAreaDefaults {}

const HIGHLIGHT = "--m-highlight";
const SHEET = Modifier.css({ position: "absolute", inset: "0", overflow: "hidden", "border-radius": "inherit", "background-color": "currentColor", "pointer-events": "none", opacity: `var(${HIGHLIGHT},0)` })
  .transition(createTransition("opacity", { duration: "short" }));

/**
 * The part of a Card that can be pressed, usually the picture with the words below it. Other buttons go into CardActions, next to it:
 * a button cannot be in another one.
 */
export const CardActionArea = (props: CardActionAreaProps, content: Content): void => {
  const p: CardActionAreaProps = { ...props, ...lookFor("cardActionArea", props) };
  const { colors = {}, parts = {} } = p;
  let m = Modifier.css({ display: "block", width: "100%", "text-align": "inherit", "border-radius": "inherit", "--m-over": "0.04" }).dark((at) => at.css({ "--m-over": "0.08" }))
    // The card cuts off what is outside of it, so the ring is inside.
    .hover((at) => at.css({ [HIGHLIGHT]: "var(--m-over)" })).focus((at) => at.css({ [HIGHLIGHT]: "0.12", "outline-offset": "-2px" }));
  if (colors.container) m = m.css({ "background-color": colors.container });
  if (colors.content) m = m.color(colors.content);
  emitPressable(p, m.overrideWith(lookModifier(p)), () => {
    content();
    Element("span", { modifier: SHEET.overrideWith(parts.focusHighlight) });
  });
};
