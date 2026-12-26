import { floatingLabel, widgetCss, type ModifierChain } from "../../framework.ts";
import type { ControlMessage } from "../form/control-message.ts";
import { controlModifier, INPUT } from "../form/form-css.ts";
import { lookModifier, type Look } from "../look/customize.ts";
import type { ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, dense, Shape, Transitions } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";

export type FieldVariant = "outlined" | "filled" | "standard";
export type FieldSize = "small" | "medium";
/**
 * `container` is the area of the field and `content` its text. `border` is the line while nothing happens, and `focused` that line and the
 * label while people are in it. `icon` is for what is at both ends.
 */
export type FieldColors = "container" | "content" | "border" | "focused" | "label" | "icon" | "error" | "helperText";
/** `field` is the box, `input` the text in it, and `outline` the line around an outlined one. */
export type FieldParts = "label" | "field" | "input" | "outline" | "startAdornment" | "endAdornment" | "helperText";
/** `shape` and `contentPadding` belong to the box, and `textStyle` to the text and the label. */
export interface FieldLook extends Look<FieldColors, FieldParts> {}

export interface FieldDefaults {
  /** "outlined" has a line around it, "filled" an area with a line below, and "standard" only the line below. Default: "outlined" */
  variant?: FieldVariant;
  /** 56 or 40px high, for an outlined one. Default: "medium" */
  size?: FieldSize;
  /** While people are in it. Default: "primary" */
  color?: ColorName;
  /** Room above and below: 16 and 8px, or 8 and 4px. Default: "none" */
  margin?: "none" | "dense" | "normal";
  /** As wide as what is around it. */
  fullWidth?: boolean;
  /** No line below a filled or a standard field. */
  disableUnderline?: boolean;
}
/** What every field is told. */
export interface FieldOptions extends ControlMessage {
  /** Its name. It lies in the field, and moves up when there is something to read. */
  label: string;
  /** Only screen readers get to know the label. */
  hiddenLabel?: boolean;
  /** People have to fill it in. The label gets a star. */
  required?: boolean;
  /** false switches it off. Default: true */
  enabled?: boolean;
}

const UNDERLINE = lightDark("rgb(0 0 0/.42)", "rgb(255 255 255/.7)");
const OUTLINE = lightDark("rgb(0 0 0/.23)", "rgb(255 255 255/.23)");
const FILL = lightDark("rgb(0 0 0/.06)", "rgb(255 255 255/.09)");
const BOX = "[data-m-field]";
const FOCUSED = `${BOX}:has(${INPUT}:focus)`;
const LINE = "[data-m-outline]";
const UNDER = "[data-m-underline]";
const quick = `${Transitions.shorter} ${Transitions.easeOut}`;
const own = (name: string, usual: string) => `var(--m-${name},${usual})`;

/** Lines and areas follow what the text in the field is doing. All of it is in the lowest layer, so a modifier for a part always wins. */
const useFieldCss = widgetCss("material-field", [
  `${BOX} ${INPUT}{color:inherit;letter-spacing:inherit}${BOX} ${INPUT}:disabled{-webkit-text-fill-color:currentColor;opacity:1;cursor:default}${BOX} ${INPUT}:focus-visible{outline:none}`,
  `${BOX} ${INPUT}:autofill{border-radius:inherit}`,
  `[data-m-control]{--k-placeholder:${lightDark("color-mix(in srgb,currentColor 42%,transparent)", "color-mix(in srgb,currentColor 50%,transparent)")}}`,
  `[data-m-control] ::placeholder{transition:opacity ${Transitions.shorter} ${Transitions.easeInOut}}`,
  "[data-m-control][data-k-float]:has(select:focus){--k-float:1}",
  // A <fieldset> leaves its line out where its <legend> is, which is where the label goes.
  `${LINE}{position:absolute;inset:-5px 0 0;margin:0;padding:0 8px;pointer-events:none;border:1px solid ${own("line", OUTLINE)};border-radius:inherit;overflow:hidden;min-width:0%;text-align:start}`,
  `${LINE}>legend{display:block;float:unset;width:auto;height:11px;padding:0;overflow:hidden;visibility:hidden;font-size:.75em;line-height:11px;white-space:nowrap;max-width:calc(var(--k-float,0)*100%);transition:max-width ${Transitions.shortest} ${Transitions.easeOut}}`,
  `${LINE}>legend>span{display:inline-block;padding:0 5px;opacity:0;visibility:visible}`,
  `@media (hover:hover){${BOX}:hover>${LINE}{border-color:${own("line", Colors.textPrimary)}}}`,
  `${FOCUSED}>${LINE}{border-width:2px;border-color:var(--m-accent)}`,
  `[data-m-error]>${BOX}>${LINE}{border-color:var(--m-error)}`,
  `[data-m-off]>${BOX}>${LINE}{border-color:${Colors.actionDisabled}}`,
  `${UNDER}::before,${UNDER}::after{content:"";position:absolute;inset:auto 0 0;pointer-events:none}`,
  `${UNDER}::before{border-bottom:1px solid ${own("line", UNDERLINE)};transition:border-bottom-color ${Transitions.shorter} ${Transitions.easeInOut}}`,
  `${UNDER}::after{border-bottom:2px solid var(--m-accent);transform:scaleX(0);transition:transform ${quick}}`,
  `@media (hover:hover){${UNDER}:hover::before{border-bottom:1px solid ${own("line", Colors.textPrimary)}}[data-m-control]:not([data-m-error],[data-m-off])>[data-m-underline=standard]:hover::before{border-bottom-width:2px}}`,
  `${UNDER}:has(${INPUT}:focus)::after{transform:scaleX(1)}`,
  `[data-m-error]>${UNDER}::before,[data-m-error]>${UNDER}::after{border-bottom-color:var(--m-error)}`,
  `[data-m-off]>${UNDER}::before{border-bottom:1px dotted ${UNDERLINE}}`,
  `@media (prefers-contrast:more){[data-m-control]{--k-placeholder:${Colors.textSecondary}}${LINE}{border-color:${own("line", Colors.textSecondary)}}}`,
  // The button that empties a field shows while people are at it.
  `${FOCUSED}{--m-clear:visible}@media (hover:hover){${BOX}:hover{--m-clear:visible}}`,
  // Here and not in the modifier, which would win over the second one.
  "[data-m-floating]{transform-origin:top left}[data-m-floating]:dir(rtl){transform-origin:top right}",
  // Safari gives empty dates no height, and centers them.
  `${BOX} input::-webkit-date-and-time-value{text-align:start;min-height:1lh}${BOX} input::-webkit-datetime-edit,${BOX} input::-webkit-datetime-edit-fields-wrapper{padding:0}`,
]);

/** Everything about the size of a field: how high it is, and where its label lies and goes. The steps are those of the density. */
interface Geometry {
  /** Before and after the text. */
  side: number;
  top: number;
  bottom: number;
  steps: number;
  /** From the top: where the label lies in the field, and where it goes. */
  rest: number;
  up: number;
}
const GEOMETRY: Record<FieldVariant, Record<FieldSize, Geometry>> = {
  outlined: { medium: { side: 14, top: 16.5, bottom: 16.5, steps: 3, rest: 16, up: -9 }, small: { side: 14, top: 8.5, bottom: 8.5, steps: 2, rest: 9, up: -9 } },
  filled: { medium: { side: 12, top: 25, bottom: 8, steps: 3, rest: 16, up: 7 }, small: { side: 12, top: 21, bottom: 4, steps: 2, rest: 13, up: 4 } },
  standard: { medium: { side: 0, top: 4, bottom: 5, steps: 1, rest: 20, up: -1.5 }, small: { side: 0, top: 1, bottom: 5, steps: 1, rest: 17, up: -1.5 } },
};
/** Without a label above the text, a filled field has the same room on both sides of it. */
const HIDDEN = { medium: { top: 16, bottom: 17 }, small: { top: 8, bottom: 9 } };
/** Internal: the room around the text of a field. */
export const geometryOf = ({ variant = "outlined", size = "medium", hiddenLabel }: Pick<FieldDefaults, "variant" | "size"> & { hiddenLabel?: boolean }): Geometry =>
  ({ ...GEOMETRY[variant][size], ...(variant === "filled" && hiddenLabel && HIDDEN[size]) });

type Frame = FieldLook & FieldDefaults & FieldOptions;

/** Internal: around the label, the field, and the message. `isUp` keeps the label up, for fields that cannot tell CSS that they hold something. */
export const frameLook = (p: Frame, isEnabled: boolean, isUp: boolean): ModifierChain => {
  useFieldCss();
  const { margin = "none", colors = {} } = p;
  let m = controlModifier({ color: p.color, isInvalid: Boolean(p.error), isEnabled, colors: { focused: colors.focused, error: colors.error } }).then(floatingLabel(isUp))
    .css({ display: "inline-flex", "flex-direction": "column", position: "relative", "min-width": "0", "max-width": "100%", "vertical-align": "top" });
  if (margin !== "none") m = m.css(margin === "normal" ? { "margin-top": "16px", "margin-bottom": "8px" } : { "margin-top": "8px", "margin-bottom": "4px" });
  if (p.fullWidth) m = m.fillMaxWidth();
  return colors.border ? m.css({ "--m-line": colors.border }) : m;
};

const textLook = (p: FieldLook): ModifierChain => variantModifier("body1").css({ "line-height": "1.4375em" }).overrideWith(lookModifier({ textStyle: p.textStyle }));
const colorOfContent = ({ container, content }: NonNullable<FieldLook["colors"]> = {}): string => content ?? (container ? contrastTextOn(container) : Colors.textPrimary);

/** Internal: the label that lies in the field and moves up. */
export const labelLook = (p: Frame): ModifierChain => {
  const { variant = "outlined", colors = {} } = p;
  const { side, rest, up, steps } = geometryOf(p);
  // Inside of an outlined or a standard field nothing moves with the density but the text, and it stays above the line.
  const [low, high] = [dense(rest, steps), variant === "filled" ? dense(up, steps) : `${up}px`];
  const room = side ? 24 : 0;
  // The label is a quarter smaller when it is up, so it has a third more room. On a line it needs a little to both sides.
  const wider = variant === "outlined" ? 8 : 0;
  let m = textLook(p).css({
    display: "block", position: "absolute", top: "0", "inset-inline-start": `${side}px`, "z-index": "1", "pointer-events": "none", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap",
    transform: `translateY(calc(${low} + (${high} - ${low}) * var(--k-float))) scale(calc(1 - 0.25 * var(--k-float)))`,
    "max-width": `calc(100% - ${room}px + (33% - ${wider}px) * var(--k-float))`,
  }).transition(createTransition(["color", "transform", "max-width"], { duration: "shorter", easing: "easeOut" })).attr("data-m-floating", "");
  const isOwnArea = variant === "filled" && colors.container;
  const color = p.error ? undefined : colors.label ?? (isOwnArea ? colorOfContent(colors) : undefined);
  if (color && p.enabled !== false) m = m.color(color);
  return m;
};

/** Internal: the box around the text. It shows the focus with its own line, in the color of the ring that everything else has. */
export const boxLook = (p: Frame, isEnabled: boolean): ModifierChain => {
  const { variant = "outlined", colors = {} } = p;
  const { container } = colors;
  let m = textLook(p).css({ position: "relative", display: "inline-flex", "align-items": "center", outline: "none", cursor: isEnabled ? "text" : "default" }).color(isEnabled ? colorOfContent(colors) : Colors.textDisabled)
    .attr("data-m-field", variant);
  if (p.fullWidth) m = m.fillMaxWidth();
  if (variant === "outlined") {
    m = m.borderRadius(Shape.borderRadius);
    if (container) m = m.css({ "background-color": container });
  }
  if (variant === "filled") {
    m = m.css({ "background-color": !isEnabled ? Colors.actionDisabledBackground : container ?? FILL, "border-radius": `${Shape.borderRadius} ${Shape.borderRadius} 0 0` })
      .transition(createTransition("background-color", { duration: "shorter", easing: "easeOut" }));
    if (isEnabled && !container) m = m.hover((at) => at.css({ "background-color": `var(--m-fill,${lightDark("rgb(0 0 0/.09)", "rgb(255 255 255/.13)")})` }));
    if (isEnabled && container) m = m.hover((at) => at.css({ "background-color": darkToneOf(container) }));
  }
  if (variant === "standard") {
    if (!p.hiddenLabel) m = m.css({ "margin-top": "16px" });
    if (container) m = m.css({ "background-color": container });
  }
  if (variant !== "outlined" && !p.disableUnderline) m = m.attr("data-m-underline", variant);
  return m.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding }));
};

export interface Ends {
  hasStart?: boolean;
  hasEnd?: boolean;
}
/** Internal: the room around the text. It belongs to the text and not to the box, so all of the field takes a press. */
export const inputPadding = (p: Frame, { hasStart, hasEnd }: Ends = {}): Record<string, string> => {
  const { side, top, bottom, steps } = geometryOf(p);
  if (p.contentPadding !== undefined) return { padding: "0" };
  return {
    "padding-top": `max(0px, ${dense(top, steps)})`, "padding-bottom": `max(0px, ${dense(bottom, steps)})`, "padding-inline-start": hasStart ? "0px" : `${side}px`, "padding-inline-end": hasEnd ? "0px" : `${side}px`,
  };
};
