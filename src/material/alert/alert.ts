import { Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { IconButton } from "../button/icon-button.ts";
import { CLOSE, ERROR, INFO, SUCCESS, WARNING } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { FontWeights } from "../theme/theme.ts";
import { contrastTextOn, lightDark, withBlack, withWhite } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import { LocalAnnounced } from "./local-announced.ts";

export type AlertSeverity = "success" | "info" | "warning" | "error";
export interface AlertDefaults extends Look<"container" | "content" | "border" | "icon", "icon" | "message" | "action" | "closeButton"> {
  /** What kind of message it is. It decides the icon and the color. Default: "success" */
  severity?: AlertSeverity;
  /** "standard" is pale, "outlined" has a line, and "filled" stands out most. Default: "standard" */
  variant?: "standard" | "outlined" | "filled";
  /** Another color than that of `severity`. */
  color?: ColorName;
  /** Name of the close button, e.g. "Close". A theme can say it for all of them: `{ alert: { closeText: "Close" } }`. Required together with `onClose`. */
  closeText?: string;
  /** For screen readers: "alert" interrupts them when it appears, "status" waits, and "none" is for one that is part of the page. Default: "alert" */
  role?: "alert" | "status" | "none";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { alert: AlertDefaults }
}
export interface AlertProps extends WithModifier, AlertDefaults {
  /** Instead of the icon of `severity`. false for none. */
  icon?: Content | false;
  /** What people can do about it, at the end, such as a small Button. */
  action?: Content;
  /** Adds a button that closes it, where there is no `action`. Take it away in here, for example with a Collapse around it. */
  onClose?: () => void;
}

const ICONS: Record<AlertSeverity, string> = { success: SUCCESS, info: INFO, warning: WARNING, error: ERROR };

const lookOf = (p: AlertDefaults): ModifierChain => {
  const { variant = "standard", severity = "success", color = severity, colors = {} } = p;
  const role = colorRole(color);
  const isFilled = variant === "filled";
  const text = isFilled ? role.contrastText : lightDark(withBlack(role.light, 60), withWhite(role.light, 60));
  const usual = isFilled ? lightDark(role.main, role.dark) : variant === "standard" ? lightDark(withWhite(role.light, 90), withBlack(role.light, 90)) : "transparent";
  const { container = usual, content = colors.container ? contrastTextOn(colors.container) : text, border = variant === "outlined" ? role.light : undefined } = colors;
  let m = paperModifier({ elevation: 0, colors: { container, content, border } }).then(variantModifier("body2")).css({ display: "flex" }).padding({ horizontal: 16, vertical: 6 });
  if (isFilled) m = m.css({ "font-weight": FontWeights.medium });
  return m.overrideWith(lookModifier(p));
};

/** A short message about something that happened, with an icon: `Alert({ severity: "error" }, () => Typography("The file is too large."))`. */
export const Alert = (props: AlertProps, content: Content): void => {
  const p: AlertProps = { ...props, ...lookFor("alert", props) };
  const { severity = "success", variant, color = severity, icon, action, onClose, closeText, colors = {}, parts = {} } = p;
  if (import.meta.env.DEV && onClose && !action && !closeText) throw new Error("Alert with onClose needs a closeText, the name of its close button.");
  const role = p.role ?? (LocalAnnounced.current ? "none" : "alert");
  const iconColor = colors.icon ?? (variant === "filled" || colors.container || colors.content ? "inherit" : colorRole(color).text);
  Element("div", { modifier: lookOf(p).attrs({ role: role === "none" ? undefined : role }).overrideWith(p.modifier) }, () => {
    if (icon !== false) {
      const place = Modifier.css({ display: "flex", "margin-inline-end": "12px", "font-size": "22px", [ICON_SIZE]: "22px", opacity: "0.9" }).padding({ vertical: 7 }).color(iconColor);
      Element("div", { modifier: place.overrideWith(parts.icon) }, icon ?? (() => SvgIcon(ICONS[severity])));
    }
    Element("div", { modifier: Modifier.css({ "min-width": "0", overflow: "auto" }).padding({ vertical: 8 }).overrideWith(parts.message) }, () => InheritText(content));
    if (!action && !onClose) return;
    const end = Modifier.css({ display: "flex", "align-items": "flex-start", "margin-inline": "auto -8px", "padding-top": "4px", "padding-inline-start": "16px" });
    Element("div", { modifier: end.overrideWith(parts.action) }, action ?? (() => {
      IconButton({ contentDescription: closeText!, size: "small", color: "inherit", onClick: onClose, modifier: parts.closeButton }, () => SvgIcon(CLOSE, { fontSize: "small" }));
    }));
  });
};
