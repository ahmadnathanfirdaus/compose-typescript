import { BasicSwitch, Element, Modifier, px, type WithModifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { asText, edgeOf } from "../theme/color-from-accent.ts";
import { Colors, Motion, Shapes, Sizes } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { choiceText, onFirstLine, rowLook, useNextRingCss } from "./choice-look.ts";
import { WithMessage, withErrorLine, type ControlMessage } from "./control-message.ts";
import { movesThumb, thumbLook } from "./thumb.ts";

/** `track` is what it looks like while it is off, and `selected` while it is on. `edge` is the side of the thumb. */
export type SwitchColors = "track" | "selected" | "border" | "thumb" | "edge" | "label" | "error";
/** `shape` belongs to the track. The corners of the thumb follow it. */
export interface SwitchLook extends Look<SwitchColors, "track" | "thumb" | "label" | "message"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { switch: SwitchLook }
}

export interface SwitchProps extends WithModifier, SwitchLook, ControlMessage {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
  /** Forms send it while the switch is on. */
  name?: string;
  /** What forms send. Browsers send "on" when it is left out. */
  value?: string;
  required?: boolean;
}

// 32px, and 26px when the theme is compact. The thumb is 8px smaller and always goes 20px.
const HEIGHT = `(${Sizes.control} * 0.6 + 5.6px)`;
const GAP = 3;

/** On or off, for something that takes effect at once. */
export const Switch = (props: SwitchProps): void => {
  useNextRingCss();
  const p = withErrorLine({ ...props, ...lookFor("switch", props) });
  const { colors = {}, parts = {}, enabled = true, shape = Shapes.small, checked } = p;
  const { selected } = colors;
  const look = checked ? { color: selected ?? Colors.primary, line: selected ? asText(selected) : Colors.primaryText } : { color: colors.track ?? Colors.off, line: Colors.controlOutline };
  let track = sunken(look.color, shape).border(1, colors.border ?? look.line).css({ display: "block", position: "relative" })
    .height(`calc(${HEIGHT})`).width(`calc(${HEIGHT} + 20px)`).then(onFirstLine(HEIGHT))
    .transition(`background-color ${Motion.fast} ease-out, border-color ${Motion.fast} ease-out`).then(forcedShape(checked ? "fill" : "rest"));
  if (!enabled) track = track.shadow("none");
  const thumb = thumbLook({
    color: colors.thumb, edge: colors.edge ?? (checked ? (selected ? edgeOf(selected) : Colors.primaryEdge) : undefined), height: Sizes.edgeSmall,
    shape: `max(0px, ${px(shape)} - ${GAP}px)`, transition: `inset-inline-start ${Motion.medium} ${Motion.standard}`,
  }).size(`calc(${HEIGHT} - 8px)`).css({ position: "absolute", top: `${GAP}px`, "inset-inline-start": `${GAP + (checked ? 20 : 0)}px` });
  WithMessage(p, (own) => BasicSwitch({
    checked, onCheckedChange: p.onCheckedChange, enabled, name: p.name, value: p.value, required: p.required, contentDescription: p.hideLabel ? p.label : undefined,
    modifier: rowLook(p, enabled).then(movesThumb(Sizes.edgeSmall, enabled)).overrideWith(own.modifier), inputModifier: Modifier.attr("data-k-ring-next", "").then(own.input),
  }, () => {
    Element("span", { modifier: track.overrideWith(parts.track) }, () => Element("span", { modifier: thumb.overrideWith(parts.thumb) }));
    if (!p.hideLabel) Text(p.label, { modifier: choiceText.overrideWith(parts.label) });
  }));
};
