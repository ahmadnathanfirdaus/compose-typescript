import { Element, Link, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { emitButton, pressReset, type PressProps } from "../../building-blocks/index.ts";
import { ripple, type RippleOptions } from "./ripple.ts";

/** Shared by everything that is either a button or a link. */
export interface PressableProps extends PressProps {
  /** Makes it a real link: it works without JavaScript and can be opened in a new tab. */
  href?: string;
  /** Opens `href` in a new tab. */
  newTab?: boolean;
  /** Another language for `href`, as in Link. */
  locale?: string;
  /** Name for screen readers when the content is not text, or not enough. */
  contentDescription?: string;
}
/** For components that can do without the wave. */
export interface WithRipple {
  /** No wave where it is pressed. */
  disableRipple?: boolean;
}

const BASE = Modifier.css({
  display: "inline-flex", "align-items": "center", "justify-content": "center", "vertical-align": "middle", "text-decoration": "none",
  // Browsers give a button the spacing of the system.
  "letter-spacing": "inherit", position: "relative", cursor: "pointer", "user-select": "none", "-webkit-user-select": "none",
}).color("inherit").disabled((m) => m.css({ cursor: "default" }));

/**
 * Internal: a <button> or <a> with a ripple and no look of its own. `look` is what the component says, and `modifier` in the options
 * wins from it. Not a composable, so it costs no extra scope.
 */
export const emitPressable = (p: PressableProps & WithRipple & WithModifier, look: ModifierChain, content: Content, wave?: RippleOptions): void => {
  const { href, enabled = true, contentDescription } = p;
  const base = pressReset().then(BASE).then(p.disableRipple ? undefined : ripple(wave));
  const modifier = base.then(look).overrideWith(p.modifier);
  if (href === undefined) emitButton(p, Modifier.attrs({ "aria-label": contentDescription }).then(modifier), content);
  else if (enabled && !p.loading) Link({ href, newTab: p.newTab, locale: p.locale, onClick: p.onClick, contentDescription, modifier }, content);
  // A link cannot be disabled. Without an address it does nothing and is skipped by Tab.
  else Element("a", { modifier, attrs: { role: "link", "aria-disabled": "true", "aria-label": contentDescription } }, content);
};
