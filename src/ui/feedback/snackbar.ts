import {
  BasicSnackbarHost, fadeIn, fadeOut, mix, slideInVertically, slideOutVertically, Modifier, Element, Icon,
  type SnackbarActions, type SnackbarHostState, type SnackbarMessage, type WithModifier,
} from "../../framework.ts";
import { Button, IconButton } from "../button/button.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { contentOn } from "../overlay/content-on.ts";
import { themeSpeed } from "../overlay/theme-speed.ts";
import { floatingLook, type FloatingColors } from "../overlay/popup-surface.ts";
import { Colors, Spacing } from "../theme/theme.ts";
import { Text } from "../text/text.ts";

/** Its state has no look and belongs to the framework. It is here as well, because one is of no use without the other. */

/** The look is for the message. `modifier` is for the layer it is in, which decides where on the screen it is. */
export interface SnackbarLook extends Look<FloatingColors | "action", "message" | "action" | "dismiss"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { snackbar: SnackbarLook }
}
export interface SnackbarHostProps extends WithModifier, SnackbarLook {}

const CROSS = "M6 6l12 12M18 6L6 18";
const slightlyBelow = () => 8;
const MOTION = {
  enter: fadeIn().plus(slideInVertically(slightlyBelow)), exit: fadeOut().plus(slideOutVertically(slightlyBelow)), animationSpec: themeSpeed("fast"),
};
// Scaffold sets the variable to the height of its bottom bar and floating button, so the message sits above them.
const PLACE = Modifier.css({ bottom: "calc(var(--k-floating-inset, 0px) + 16px)", left: "16px", right: "16px" });

/** The place where messages appear. Once in the layout. */
export const SnackbarHost = (state: SnackbarHostState, props: SnackbarHostProps = {}): void => {
  const p = { ...props, ...lookFor("snackbar", props) };
  BasicSnackbarHost(state, { ...MOTION, modifier: PLACE.overrideWith(p.modifier) }, (message, actions) => SnackbarContent(message, actions, p));
};

const OVER = mix("currentColor", 14, "transparent");
const onMessage = Modifier.hover((m) => m.background(OVER)).focus((m) => m.css({ "outline-color": "currentColor", "outline-offset": "-3px" }));
const box = Modifier.css({ "pointer-events": "auto", display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: `0 ${Spacing.medium}` }).widthIn({ min: "min(280px, 100%)", max: 560 });

const BUTTONS = Modifier.css({ display: "flex", "flex-wrap": "wrap", "justify-content": "flex-end", "align-items": "center", gap: "4px", "margin-inline-start": "auto" });

const SnackbarContent = (message: SnackbarMessage, { act, dismiss }: SnackbarActions, p: SnackbarLook): void => {
  const { action, dismissLabel } = message;
  const { colors = {}, parts = {}, contentPadding } = p;
  const { container = Colors.inverseSurface } = colors;
  // The buttons bring room of their own.
  const padding = contentPadding ?? { left: 18, right: action || dismissLabel ? 8 : 18, vertical: action || dismissLabel ? 6 : 12 };
  Element("div", { modifier: box.then(floatingLook({ ...p, colors: { ...colors, container }, contentPadding: padding })).overrideWith(parts.message) }, () => {
    // A text that needs several lines gets them for itself, and the buttons go below it.
    Text(message.text, { modifier: Modifier.css({ flex: "1 1 auto", "max-width": "100%" }).padding({ vertical: action || dismissLabel ? 6 : 0 }) });
    if (!action && !dismissLabel) return;
    Element("div", { modifier: BUTTONS }, () => {
      if (action) {
        Button({
          variant: "text", size: "small", colors: { content: colors.action ?? (colors.container ? contentOn(container) : Colors.inversePrimary) },
          onClick: act, modifier: onMessage.overrideWith(parts.action),
        }, () => Text(action.label));
      }
      if (dismissLabel) {
        IconButton({ contentDescription: dismissLabel, size: "small", onClick: dismiss, modifier: onMessage.overrideWith(parts.dismiss) }, () => Icon(CROSS, { size: 18 }));
      }
    });
  });
};
