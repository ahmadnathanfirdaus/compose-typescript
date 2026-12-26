import { BasicSwitch, Element, mix, Modifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole } from "../theme/color-roles.ts";
import { Colors, createTransition, Shadows } from "../theme/theme.ts";
import { lightDark } from "../theme/tones.ts";
import { ChoiceFrame, type ChoiceColors, type ChoiceDefaults, type ChoiceOptions, type ChoiceParts } from "./choice-frame.ts";
import { choiceColors, COVER } from "./switch-base.ts";

/**
 * `checked` is the thumb while it is on, and the track follows from it. `thumb` and `track` are what it looks like while it is off.
 * `shape` belongs to the track.
 */
export interface SwitchDefaults extends Look<ChoiceColors | "thumb" | "track", ChoiceParts | "thumb" | "track">, ChoiceDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { switch: SwitchDefaults }
}
export interface SwitchProps extends ChoiceOptions, SwitchDefaults {
  /** Whether it is on. */
  checked: boolean;
  /** Gets the new state after a press. */
  onCheckedChange: (checked: boolean) => void;
}

/** All of it, what the track keeps free around it, the area around the thumb, the thumb, and how far that moves. */
const SIZES = {
  medium: { width: 58, height: 38, room: 12, base: 38, thumb: 20, way: 20 },
  small: { width: 40, height: 24, room: 7, base: 24, thumb: 16, way: 16 },
};
const MOVES = createTransition("inset-inline-start", { duration: "shortest" });
const [black, white] = ["rgb(0 0 0/1)", "rgb(255 255 255/1)"];
/** `percent` of the color, and the rest black or white. */
const faint = (color: string, percent: number, rest: string): string => `color-mix(in srgb, ${color} ${percent}%, ${rest})`;

/** On or off, for something that takes effect at once: `Switch({ label: "Wi-Fi", checked, onCheckedChange })`. */
export const Switch = (props: SwitchProps): void => {
  const p: SwitchProps = { ...props, ...lookFor("switch", props) };
  const { checked, size = "medium", color = "primary", edge, colors = {}, parts = {} } = p;
  const enabled = isEnabledHere(p.enabled);
  const { width, height, room, base, thumb, way } = SIZES[size];
  const { over } = choiceColors(p);
  // An area, so it is the color itself and not its tone for text.
  const on = checked ? colors.checked ?? (color === "default" ? undefined : colorRole(color).main) : undefined;
  const thumbColor = on ?? (checked ? undefined : colors.thumb) ?? lightDark(white, Colors.grey300);
  const faded = on ? lightDark(faint(on, 38, white), faint(on, 45, black)) : lightDark(Colors.grey100, Colors.grey600);
  const trackColor = on ?? (checked ? undefined : colors.track) ?? lightDark(black, white);
  const isOwnTrack = !checked && colors.track !== undefined;
  const alpha = !enabled ? [12, 20] : checked ? [50, 50] : isOwnTrack ? [100, 100] : [38, 30];

  let area = Modifier.position("absolute").size(base).css({
    top: "0", "inset-inline-start": checked ? `${way}px` : "0px", display: "inline-flex", "align-items": "center", "justify-content": "center", "border-radius": "50%", "background-color": "transparent", "z-index": "1",
  }).color(enabled ? thumbColor : faded).transition(`${MOVES}, ${createTransition("background-color", { duration: "shortest" })}`);
  if (!p.disableRipple && enabled) area = area.then(ripple({ centered: true })).hover((at) => at.css({ "background-color": checked ? over : Colors.actionHover }));

  ChoiceFrame(p, enabled, (own) => {
    let m = Modifier.position("relative").size(width).height(height).css({
      display: "inline-flex", padding: `${room}px`, "flex-shrink": "0", "vertical-align": "middle", isolation: "isolate", cursor: enabled ? "pointer" : "default", "border-radius": `${height / 2}px`,
    });
    if (edge) m = m.css({ [`margin-inline-${edge}`]: "-8px" });
    Element("span", { modifier: m.overrideWith(lookModifier({ contentPadding: p.contentPadding })).overrideWith(parts.control).overrideWith(own.outer) }, () => {
      Element("span", { modifier: area }, () => {
        // As wide as the whole switch, and it stays where it is while the thumb moves.
        const cover = COVER.css({ inset: "0 auto auto 0", "inset-inline": `${checked ? -way : 0}px auto`, "border-radius": `${height / 2}px` }).width(width).transition(MOVES);
        BasicSwitch({
          checked, onCheckedChange: p.onCheckedChange, enabled, name: p.name, value: p.value, required: p.required, contentDescription: p.contentDescription, modifier: cover.then(own.input).overrideWith(parts.input),
        });
        Element("span", {
          modifier: Modifier.size(thumb).css({ "border-radius": "50%", "background-color": "currentColor" }).shadow(Shadows[1]).then(forcedShape("knob")).overrideWith(parts.thumb),
        });
      });
      Element("span", {
        modifier: Modifier.css({
          width: "100%", height: "100%", "border-radius": "7px",
          "background-color": alpha[0] === 100 ? trackColor : lightDark(mix(trackColor, alpha[0], "transparent"), mix(trackColor, alpha[1], "transparent")),
        }).transition(createTransition("background-color", { duration: "shortest" })).then(forcedShape(checked ? "fill" : "rest")).overrideWith(lookModifier({ shape: p.shape })).overrideWith(parts.track),
      });
    });
  });
};
