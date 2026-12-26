import { BasicButton, Modifier, ProvideTextStyle, type BasicButtonProps, type Content } from "compose-typescript";
import { theme } from "../theme.ts";

const { colors, corners, motion, space, text } = theme;

const LOOK = Modifier.padding({ horizontal: space.m, vertical: 12 }).borderRadius(corners.control)
  .background(colors.ink).color(colors.paper)
  .transition(`scale ${motion.quick}`)
  .active((m) => m.scale(0.97))
  .disabled((m) => m.alpha(0.5));

/** BasicButton is the <button> with the keyboard and the focus. This adds how it looks. What a page passes as `modifier` still wins, in every state. */
export const Button = (p: BasicButtonProps, content: Content) => {
  BasicButton({ ...p, modifier: LOOK.overrideWith(p.modifier) }, () => ProvideTextStyle(text.label, content));
};
