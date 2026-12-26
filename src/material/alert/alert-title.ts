import { Modifier, type Content } from "../../framework.ts";
import { lookFor } from "../look/customize.ts";
import { FontWeights } from "../theme/theme.ts";
import { Typography, type TypographyDefaults, type TypographyProps } from "../typography/typography.ts";

export interface AlertTitleDefaults extends TypographyDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { alertTitle: AlertTitleDefaults }
}
export interface AlertTitleProps extends TypographyProps {}
/** The first line of an Alert that has more to say: `Alert({ severity: "error" }, () => { AlertTitle("Not saved"); Typography("Try again later."); })`. */
export const AlertTitle = (text: string | Content, props: AlertTitleProps = {}): void => {
  const look: TypographyProps = { variant: "body1", as: "div", gutterBottom: true, ...props, ...lookFor("alertTitle", props), modifier: Modifier.css({ "font-weight": FontWeights.medium, "margin-top": "-2px" }).overrideWith(props.modifier) };
  if (typeof text === "string") Typography(text, look);
  else Typography(look, text);
};
