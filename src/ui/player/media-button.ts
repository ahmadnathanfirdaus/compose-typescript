import { BasicButton, BasicToggleButton, mix, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { heldDown } from "../look/relief.ts";
import { Motion, Shapes, Sizes } from "../theme/theme.ts";

export interface MediaButtonProps extends WithModifier {
  label: string;
  onClick: () => void;
  enabled?: boolean;
  /** For buttons that stay on, such as shuffle. */
  pressed?: boolean;
  /** Looks like one that is on, for a button whose name says its state. */
  isOn?: boolean;
  /** Tooltip with the name and shortcut. */
  title?: string;
}
/** Lies flat, so the picture and the play button stay what people see. It takes the color around it, for pictures and for cards. */
const look = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", cursor: "pointer" })
  .size(Sizes.row).borderRadius(Shapes.small).color("inherit").transition(`background-color ${Motion.fast} ease-out`)
  .hover((m) => m.background(mix("currentColor", 14, "transparent"))).active((m) => m.background(mix("currentColor", 24, "transparent")))
  .focus((m) => m.css({ "outline-offset": "-3px" })).disabled((m) => m.css({ cursor: "not-allowed", opacity: "0.4" }));

export const MediaButton = (p: MediaButtonProps, icon: Content): void => {
  // The icons take a size, and a Basic button would give its state.
  const content = () => icon();
  const { label: contentDescription, enabled, pressed, onClick, title } = p;
  const m = (pressed || p.isOn ? look.overrideWith(heldDown()) : look).attrs({ title }).overrideWith(p.modifier);
  if (pressed === undefined) BasicButton({ onClick, enabled, contentDescription, modifier: m }, content);
  else BasicToggleButton({ checked: pressed, onCheckedChange: () => onClick(), enabled, contentDescription, modifier: m }, content);
};
