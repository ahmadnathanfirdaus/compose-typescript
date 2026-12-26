import type { Content } from "../../framework.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { lookFor, withModifierColor } from "../look/customize.ts";
import { ButtonDefaults, reach, withIcons, type ButtonLook, type ButtonProps } from "./button.ts";

export interface LinkButtonProps extends PressableProps, ButtonLook, Pick<ButtonProps, "variant" | "size" | "leadingIcon" | "trailingIcon"> {
  href: string;
}
/** A link that looks like a button, for the main way to another page. */
export const LinkButton = (props: LinkButtonProps, content: Content): void => {
  const look = withModifierColor({ ...lookFor("button", props), modifier: props.modifier });
  const { href, newTab, locale, onClick, enabled, contentDescription, variant, size, leadingIcon, trailingIcon } = props;
  Pressable({
    href, newTab, locale, onClick, enabled, contentDescription,
    modifier: ButtonDefaults.modifier(variant, enabled, size, look).then(reach(size)).overrideWith(props.modifier),
  }, withIcons({ leadingIcon, trailingIcon, parts: look.parts }, content));
};
