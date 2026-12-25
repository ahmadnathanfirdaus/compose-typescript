import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Motion, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";

export interface MediaButtonProps extends WithModifier {
  label: string;
  onClick: () => void;
  enabled?: boolean;
  /** For buttons that stay on, such as shuffle. */
  pressed?: boolean;
  /** Tooltip with the name and shortcut. */
  title?: string;
}
/** Takes the color around it, so it works on a picture and on a card. */
const look = Modifier
  .css({
    display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", border: "0", "background-color": "transparent",
    color: "inherit", cursor: "pointer", padding: "0",
  })
  .size(44).borderRadius(Shapes.full).transition(`background-color ${Motion.fast}`)
  .hover((m) => m.css({ "background-color": "color-mix(in srgb, currentColor 14%, transparent)" }))
  .focus((m) => m.css({ "outline-color": "currentColor", "outline-offset": "-4px" }));

export const MediaButton = (p: MediaButtonProps, icon: Content): void => {
  const enabled = p.enabled ?? true;
  const m = enabled ? look : look.css({ cursor: "not-allowed" }).alpha(0.4);
  Element("button", {
    modifier: m.then(p.pressed ? Modifier.color(Colors.primary) : undefined).then(p.modifier),
    attrs: {
      type: "button", disabled: !enabled, title: p.title, "aria-label": p.label,
      "aria-pressed": p.pressed === undefined ? undefined : String(p.pressed),
    },
    on: { click: () => p.onClick() },
  }, icon);
};
