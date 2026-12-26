import { mix, Modifier, px, widgetCss, type ModifierChain, type Size, type Sides } from "../../framework.ts";
import { lookModifier, type Look } from "../look/customize.ts";
import { PRESSED, raised, sunken } from "../look/relief.ts";
import { Colors, Elevation, Motion, Shapes, Sizes } from "../theme/theme.ts";

/**
 * `container` is the box, `content` the text in it, and `border` its line. A field that is wrong takes `error` for the
 * line and the message, so another border does not hide that.
 */
export type FieldColors = "container" | "content" | "border" | "error" | "label" | "message" | "icon";
/** `field` is the box itself, and `input` the text in it. `icon` counts for the one before and the one after the text. */
export type FieldParts = "field" | "input" | "label" | "message" | "counter" | "icon" | "prefix" | "suffix";
/** `shape`, `textStyle`, and `contentPadding` go to the box. `modifier` goes around the label, the box, and the message. */
export interface FieldLook extends Look<FieldColors, FieldParts> {}
/** For a field that opens something. It is a key, `edge` is its side, and `arrow` tells that it opens. */
export interface KeyFieldLook extends Look<FieldColors | "edge", FieldParts | "arrow"> {}

/**
 * "outlined" has a line around it, for forms. "filled" is quieter: a hollow with a line only at the bottom, for toolbars, headers,
 * and other places where a field stands next to other things.
 */
export type FieldVariant = "outlined" | "filled";

export interface FieldState {
  isInvalid?: boolean;
  isEnabled?: boolean;
  /** It takes nothing in, so it lies flat. */
  isReadOnly?: boolean;
}

/** What the text and the icons keep from the edge. Buttons in the field read it, so their icons line up with it. */
const EDGE = "--field-x";
const PADDING = 12;
const sideOf = (padding: Size | Sides | undefined, side: "left" | "right"): string => {
  if (padding === undefined) return `${PADDING}px`;
  return px((typeof padding === "object" ? padding[side] ?? padding.horizontal : padding) || "0px");
};

const place = (look: FieldLook): ModifierChain =>
  Modifier.fillMaxWidth().heightIn({ min: Sizes.control }).padding({ horizontal: PADDING }).css({ [EDGE]: sideOf(look.contentPadding, "right") });

/** A well with everything it says about its state, but for hovering. */
export const stillWell = (variant: FieldVariant = "outlined", { isInvalid, isEnabled = true, isReadOnly }: FieldState = {}, look: FieldLook = {}): ModifierChain => {
  const { colors = {} } = look;
  const isFilled = variant === "filled";
  const error = colors.error ?? Colors.error;
  const line = isInvalid ? error : colors.border ?? (isFilled ? "transparent" : isReadOnly ? Colors.outline : Colors.controlOutline);
  const shadows = [
    isInvalid && `inset 0 0 0 1px ${error}`, isFilled && !isInvalid && !colors.border && `inset 0 -1px 0 ${Colors.controlOutline}`, isEnabled && !isReadOnly && Elevation.well,
  ].filter(Boolean);
  return place(look).then(sunken(colors.container ?? (isReadOnly ? "transparent" : isFilled ? Colors.tray : Colors.well)))
    .border(1, line).shadow(shadows.join(", ") || "none").color(colors.content ?? Colors.onSurface).css({ "--field-ink": colors.content ?? Colors.onSurface })
    .transition(`border-color ${Motion.fast} ease-out, background-color ${Motion.fast} ease-out`).overrideWith(lookModifier(look));
};
export const wellLook = (variant: FieldVariant = "outlined", state: FieldState = {}, look: FieldLook = {}): ModifierChain => {
  const { isEnabled = true, isReadOnly, isInvalid } = state;
  const m = stillWell(variant, state, look);
  if (!isEnabled || isReadOnly || isInvalid) return m;
  const { border, container } = look.colors ?? {};
  if (variant === "outlined") return border ? m : m.hover((h) => h.css({ "border-color": Colors.muted }));
  return container ? m : m.hover((h) => h.background(mix(Colors.onSurface, 5, Colors.tray)));
};

export interface KeyFieldState extends Omit<FieldState, "isReadOnly"> {
  /** While its list is open, it stays down. */
  isOpen?: boolean;
}
/** A field that is a key, because pressing it opens something. */
export const keyLook = ({ isInvalid, isEnabled = true, isOpen }: KeyFieldState = {}, look: KeyFieldLook = {}): ModifierChain => {
  const { colors = {} } = look;
  const error = colors.error ?? Colors.error;
  const m = raised({
    color: colors.container, contentColor: colors.content, edge: colors.edge, shadow: isInvalid ? `inset 0 0 0 1px ${error}` : undefined,
  }).then(place(look)).border(1, isInvalid ? error : colors.border ?? (colors.container ? "transparent" : Colors.outline));
  return (isEnabled && !isOpen ? m : m.overrideWith(Modifier.css({ ...PRESSED, ...(!isEnabled && { cursor: "not-allowed" }) }))).overrideWith(lookModifier(look));
};

/** For people who draw a field themselves, such as with the decorationBox of BasicTextField. */
export const TextFieldDefaults = {
  shape: Shapes.small,
  contentPadding: { horizontal: PADDING },
  /** The box around the text. */
  modifier: wellLook,
};

const CROSS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 6l12 12M18 6L6 18'/%3E%3C/svg%3E")`;
/** For an element with the attribute data-k-field: it shows the focus in place of the text inside it, because it looks like the field. */
export const useFieldCss = widgetCss("field", [
  "@supports selector(:has(*)){[data-k-field] :is(input,textarea,select):focus-visible{outline:none}" +
  "[data-k-field]:has(:is(input,textarea):focus-visible){outline:2px solid var(--k-ring,CanvasText);outline-offset:2px}" +
  "[data-k-field=key]:has(:is(input,select):focus-visible){outline:2px solid var(--k-ring,CanvasText);outline-offset:max(3px,var(--ui-sizes-edge) + 1px)}}",
  // Browsers paint a field that they filled in light blue or yellow, and allow nobody to change that. So only its letters get that
  // background, and then a color on top of it.
  "[data-k-field] :is(input,textarea):autofill{background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:var(--field-ink);caret-color:var(--field-ink)}",
  // Safari centers dates, and gives empty ones no height.
  "[data-k-field] input::-webkit-date-and-time-value{text-align:start;min-height:1lh}[data-k-field] input::-webkit-datetime-edit,[data-k-field] input::-webkit-datetime-edit-fields-wrapper{padding:0}[data-k-field] input::-webkit-calendar-picker-indicator{cursor:pointer;margin:0;padding:4px}",
  `[data-k-field] input::-webkit-search-cancel-button{appearance:none;-webkit-appearance:none;width:18px;height:18px;margin-inline-start:8px;cursor:pointer;background:${Colors.muted};mask:${CROSS} center/contain no-repeat;-webkit-mask:${CROSS} center/contain no-repeat}`,
  // Without colors, a thick line tells that something is wrong.
  "@media (forced-colors:active){[data-k-field]:has(>[aria-invalid=true]){border-width:3px!important}}",
  // The list of a select. Where the system draws it, as on phones and on a Mac, that wins.
  `[data-k-field=key] select :is(option,optgroup){background:${Colors.surfaceRaised};color:${Colors.onSurface}}`,
]);
