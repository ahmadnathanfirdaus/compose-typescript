import { CompositionLocalProvider, Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, provideLooks } from "../look/customize.ts";
import { px } from "../../framework.ts";
import { Shadows, Shape } from "../theme/theme.ts";
import type { ButtonDefaults, ButtonVariant } from "./button.ts";
import { GROUP, LocalGroup, useJoinedCss, type GroupOrientation } from "./joined.ts";

export interface ButtonGroupDefaults extends ButtonDefaults {
  /** The look of all buttons inside. Default: "outlined" */
  variant?: ButtonVariant;
  /** Default: "horizontal" */
  orientation?: GroupOrientation;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { buttonGroup: ButtonGroupDefaults }
}
export interface ButtonGroupProps extends WithModifier, ButtonGroupDefaults {
  /** What the buttons do together, for screen readers. */
  contentDescription?: string;
}
/**
 * Buttons that belong together, joined to one. Everything that a Button takes for its look is said here for all of them; what a button
 * says itself wins. Default: outlined
 */
export const ButtonGroup: ContainerWidget<ButtonGroupProps> = (a: ButtonGroupProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const { orientation = "horizontal", modifier, contentDescription, ...given } = { ...props, ...lookFor("buttonGroup", props) };
  const { variant = "outlined", size = "medium", color = "primary", fullWidth, disableElevation, shape = Shape.borderRadius } = given;
  useJoinedCss();
  let m = Modifier.css({ display: fullWidth ? "flex" : "inline-flex" }).borderRadius(px(shape)).attr(GROUP, orientation).semantics({ role: "group", label: contentDescription });
  if (orientation === "vertical") m = m.css({ "flex-direction": "column" });
  if (fullWidth) m = m.fillMaxWidth();
  if (variant === "contained" && !disableElevation) m = m.shadow(Shadows[2]);
  Element("div", { modifier: m.overrideWith(modifier) }, () => {
    CompositionLocalProvider([LocalGroup.provides(orientation)], () => provideLooks({ button: { ...given, variant, size, color } }, content!));
  });
};
