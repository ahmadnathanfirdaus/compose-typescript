/**
 * The look of Compose UI. Height tells what a thing does: a key stands out and can be pressed, a well is sunken and takes
 * something in, a plate lies flat and holds other things. An edge is a promise, so nothing that cannot be pressed has one.
 */
import { Modifier, px, type ModifierChain, type Size } from "../../framework.ts";
import { edgeOf, readableOn } from "../theme/color-from-accent.ts";
import { Colors, Elevation, Motion, Shapes, Sizes } from "../theme/theme.ts";

export interface RaisedOptions {
  /** Default: Colors.key. The colors of the text and the side fit any color, unless you say others. */
  color?: string;
  contentColor?: string;
  /** The color of its side. */
  edge?: string;
  /** How far it stands out. Default: Sizes.edge, which follows the density. */
  height?: Size;
  shape?: Size;
  /** A soft shadow below the side, for a key that lies on a picture: Elevation.level3. */
  shadow?: string;
}

/** How high the key is at the moment. States only change this number, and everything else follows from it. */
const UP = "--key-up";
/** How far it stands out at rest. */
const REST = "--key-height";
const at = (height: string): Record<string, string> => ({ [UP]: height });
/** 1px more, but nothing for a theme whose keys have no side. */
const lifted = (height: string): string => `calc(${height} + min(${height}, 1px))`;

/** The ring goes around the side as well. */
const ring = (height: string): string => `max(3px, ${height} + 1px)`;

const TRANSITION = ["box-shadow", "translate", "background-color", "border-color", "color"].map((what) => `${what} ${Motion.fast} ease-out`).join(", ");

/**
 * Whatever does something when it is pressed. The layout never changes: the room of the element is the key at rest, with
 * half of its side above the middle.
 */
export const raised = ({ color, contentColor, edge, height = Sizes.edge, shape = Shapes.small, shadow }: RaisedOptions = {}): ModifierChain => {
  const side = edge ?? (color === undefined ? Colors.keyEdge : edgeOf(color));
  const text = contentColor ?? (color === undefined ? Colors.onSurface : readableOn(color));
  const h = px(height);
  return Modifier.background(color ?? Colors.key).color(text).borderRadius(px(shape))
    // Contrast themes take the colors away. Then this line shows where the key is.
    .css({
      ...at(h), [REST]: h, border: "1px solid transparent", "background-clip": "border-box", cursor: "pointer",
      "box-shadow": `0 var(${UP}) 0 ${side}${shadow ? `, ${shadow}` : ""}`,
      translate: `0 calc(${h} / -2 + (${h} - var(${UP})) * ${Motion.travel})`,
    })
    // The theme gives it an area for the pointer that includes the side and does not move, see KEY_CSS.
    .attr("data-k-key", "")
    .transition(TRANSITION)
    .hover((m) => m.css(at(lifted(h))))
    .active((m) => m.css({ ...at("0px"), "transition-duration": Motion.press }))
    .focus((m) => m.css({ "outline-offset": ring(h) }))
    .disabled((m) => m.css({ ...at("0px"), cursor: "not-allowed", opacity: "0.5" }));
};

/** For a key that stays down for good, or while it is on. Use it with overrideWith(), so hovering does not raise it either. */
export const PRESSED: Record<string, string> = at("0px");

/**
 * A key that is on: it stays down, takes the tint of the accent, and has the shadow of something sunken. On top of raised():
 * `raised().overrideWith(isOn ? heldDown() : undefined)`.
 */
export const heldDown = (color: string = Colors.primaryContainer, contentColor: string = Colors.onPrimaryContainer): ModifierChain =>
  Modifier.background(color).color(contentColor).css({ ...PRESSED, "box-shadow": Elevation.well });

/** What takes something in: fields, tracks, and drop areas. */
export const sunken = (color: string = Colors.well, shape: Size = Shapes.small): ModifierChain =>
  Modifier.background(color).borderRadius(px(shape)).shadow(Elevation.well);

const TRAY_PADDING = "3px";
/** The sunken place of keys that belong together, such as tabs and segments. What is chosen in it is a trayKey(). */
export const tray = (color: string = Colors.tray, shape: Size = `calc(${Shapes.small} + ${TRAY_PADDING})`): ModifierChain =>
  // The line is seen in contrast themes only. With the padding it takes 3px on every side.
  sunken(color, shape).padding(`calc(${TRAY_PADDING} - 1px)`).border(1, "transparent").css({ "background-clip": "border-box" });

export interface TrayKeyOptions {
  selected: boolean;
  /** Of the chosen one. */
  color?: string;
  contentColor?: string;
  edge?: string;
  shape?: Size;
}
/** One of the keys in a tray(): the chosen one stands out, and the others lie in it, with quieter text. */
export const trayKey = ({ selected, color = Colors.key, contentColor = Colors.onSurface, edge = Colors.keyEdge, shape = Shapes.small }: TrayKeyOptions): ModifierChain =>
  Modifier.background(selected ? color : "transparent").color(selected ? contentColor : Colors.muted).borderRadius(px(shape))
    .css({
      border: "1px solid transparent", "background-clip": "border-box", cursor: "pointer",
      "box-shadow": selected ? `0 ${Sizes.edgeSmall} 0 ${edge}` : "none", translate: `0 ${selected ? `calc(${Sizes.edgeSmall} / -2)` : "0px"}`,
    })
    .transition(TRANSITION)
    .hover((m) => (selected ? m : m.color(Colors.onSurface).background(`color-mix(in oklab, ${Colors.onSurface} 7%, transparent)`)))
    // A tray has little room, so the ring lies close to the key.
    .focus((m) => m.css({ "outline-offset": "0px" }))
    .disabled((m) => m.css({ cursor: "not-allowed", opacity: "0.5" }));

/** What holds other things. It lies flat. */
export const plate = (color: string = Colors.surface, shape: Size = Shapes.medium): ModifierChain => Modifier.background(color).borderRadius(px(shape));

/** What lies above the page for a while: menus, popovers, and dialogs. Without the border that browsers draw around those. */
export const floating = (color: string = Colors.surfaceRaised, shape: Size = Shapes.medium): ModifierChain =>
  Modifier.background(color).color(Colors.onSurface).borderRadius(px(shape)).shadow(`0 ${Sizes.edge} 0 ${Colors.keyEdge}, ${Elevation.level4}`)
    // The outline is seen in contrast themes only.
    .css({ border: "0", outline: "1px solid transparent", "outline-offset": "-1px" });

/** Something without height that still answers: quiet buttons, menu items, and rows that can be pressed. */
export const quiet = (color: string = Colors.surfaceVariant): ModifierChain =>
  Modifier.css({ cursor: "pointer" }).transition(`background-color ${Motion.fast} ease-out`)
    .hover((m) => m.background(color)).active((m) => m.background(color).css({ filter: "brightness(0.95)" }))
    .disabled((m) => m.background("transparent").css({ cursor: "not-allowed", opacity: "0.5" }));
