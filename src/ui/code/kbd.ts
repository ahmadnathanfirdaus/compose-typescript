import { Element, key, Modifier, visuallyHidden, type WithModifier } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes, Typography } from "../theme/theme.ts";

export interface KbdLook extends Look<"container" | "content" | "border", "key"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { kbd: KbdLook }
}
export interface KbdProps extends WithModifier, KbdLook {
  /** What screen readers say in place of signs such as ⌘. */
  contentDescription?: string;
}

/**
 * Keys to press, in a text or a menu: Kbd("Ctrl+K"), or Kbd(["Ctrl", "+"]) for the plus key itself. It lies flat, because it is a picture of a
 * key, and pressing it does nothing.
 */
export const Kbd = (keys: string | readonly string[], props: KbdProps = {}): void => {
  const p = { ...props, ...lookFor("kbd", props) };
  const { colors = {}, contentDescription } = p;
  const names = typeof keys === "string" ? (keys.length > 1 ? keys.split("+").map((name) => name.trim()).filter(Boolean) : [keys]) : keys;
  const look = Modifier.css(textCss({ style: Typography.labelSmall })).css({ "font-family": "inherit", display: "inline-block", "text-align": "center", "white-space": "nowrap", "min-width": "1.7em", "box-sizing": "border-box", "line-height": "1.5" })
    .padding({ horizontal: 5 }).background(colors.container ?? Colors.surfaceVariant).color(colors.content ?? Colors.onSurface).border(1, colors.border ?? Colors.outline).borderRadius(Shapes.extraSmall)
    .overrideWith(lookModifier(p)).overrideWith(p.parts?.key);
  Element("kbd", { modifier: Modifier.css({ "font-family": "inherit", display: "inline-flex", "align-items": "center", gap: "3px", "vertical-align": "baseline", direction: "ltr" }).overrideWith(p.modifier) }, () => {
    if (contentDescription) Element("span", { modifier: visuallyHidden, text: contentDescription });
    names.forEach((name, i) => key(i, () => Element("kbd", { modifier: look, attrs: { "aria-hidden": contentDescription ? "true" : null }, text: name })));
  });
};
