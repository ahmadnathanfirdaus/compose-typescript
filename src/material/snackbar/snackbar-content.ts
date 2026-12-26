import { Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { LocalAnnounced } from "../alert/local-announced.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { Colors, INK } from "../theme/theme.ts";
import { contrastTextOn, lightDark, withBlack, withWhite } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";

export interface SnackbarContentDefaults extends Look<"container" | "content" | "border", "message" | "action"> {
  /** For screen readers: "alert" interrupts them when it appears, "status" waits. Default: "alert", and "none" in a Snackbar, which reads it itself */
  role?: "alert" | "status" | "none";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { snackbarContent: SnackbarContentDefaults }
}
export interface SnackbarContentProps extends WithModifier, SnackbarContentDefaults {
  /** One short sentence. */
  message: string | Content;
  /** Small buttons at the end. With `color: "inherit"` they can be read on it. */
  action?: Content;
}

/** Nearly the opposite of the page: dark on a light one, and light on a dark one. */
const CONTAINER = lightDark(withBlack(Colors.backgroundDefault, 80), withWhite(Colors.backgroundDefault, 98));
const CONTENT = lightDark("rgb(255 255 255/1)", INK);

/** The dark bar of a Snackbar, for a place of your own. */
export const SnackbarContent = (props: SnackbarContentProps): void => {
  const p = { ...props, ...lookFor("snackbarContent", props) };
  const { message, action, colors = {}, parts = {}, role = LocalAnnounced.current ? "none" : "alert" } = p;
  const { container = CONTAINER, content = colors.container ? contrastTextOn(colors.container) : CONTENT } = colors;
  const m = paperModifier({ elevation: 6, colors: { container, content, border: colors.border } }).then(variantModifier("body2")).css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", "flex-grow": "1", "background-image": "none" })
    .padding({ horizontal: 16, vertical: 6 }).sm((at) => at.css({ "flex-grow": "initial", "min-width": "288px" }));
  Element("div", { modifier: m.overrideWith(lookModifier(p)).attrs({ role: role === "none" ? undefined : role }).overrideWith(p.modifier) }, () => {
    const words = Modifier.padding({ vertical: 8 }).overrideWith(parts.message);
    if (typeof message === "string") Element("div", { modifier: words, text: message });
    else Element("div", { modifier: words }, () => InheritText(message));
    if (action) Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", "margin-inline": "auto -8px", "padding-inline-start": "16px" }).overrideWith(parts.action) }, action);
  });
};
