import { emitButton } from "../../basic/choice/button.ts";
import { pressReset } from "../../basic/choice/press-reset.ts";
import type { Content } from "../../runtime/composer.ts";
import { Link } from "../../router/link.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";

/** Shared by everything that is either a button or a link. */
export interface PressableProps extends WithModifier {
  onClick?: () => void;
  /** Makes it a real link: it works without JavaScript and can be opened in a new tab. */
  href?: string;
  newTab?: boolean;
  enabled?: boolean;
  /** Name for screen readers when the content is not text, or not enough. */
  contentDescription?: string;
}

/** Internal: a <button> or <a> without any look of its own. */
export const Pressable = (p: PressableProps, content: Content): void => {
  const { href, newTab, onClick, enabled = true, contentDescription } = p;
  const modifier = pressReset().color("inherit").then(p.modifier);
  if (href === undefined) {
    emitButton({ onClick, enabled }, Modifier.attrs({ "aria-label": contentDescription }).then(modifier), content);
  } else if (enabled) {
    Link({ href, newTab, onClick, contentDescription, modifier }, content);
  } else {
    // A link cannot be disabled. Without an address it does nothing and is skipped by Tab.
    Element("a", { modifier, attrs: { role: "link", "aria-disabled": "true", "aria-label": contentDescription } }, content);
  }
};
