import type { Content } from "../../runtime/composer.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { ButtonDefaults, withIcons, type ButtonProps } from "./button.ts";

export interface LinkButtonProps extends PressableProps, Pick<ButtonProps, "variant" | "size" | "leadingIcon" | "trailingIcon"> {
  href: string;
}
/** A link that looks like a button, for the main way to another page. */
export const LinkButton = (p: LinkButtonProps, content: Content): void => {
  const { variant, size, leadingIcon, trailingIcon, ...press } = p;
  Pressable({ ...press, modifier: ButtonDefaults.modifier(variant, p.enabled, size).then(p.modifier) }, withIcons({ leadingIcon, trailingIcon }, content));
};
