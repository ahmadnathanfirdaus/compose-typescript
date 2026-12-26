import { Element, Modifier, widgetCss, type ModifierChain, type SliderMark, type SliderSlots, type SliderThumb } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import type { Look } from "../look/customize.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, Shadows } from "../theme/theme.ts";
import { lightDark } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";

/** `rail` is all of the way, `track` the chosen part of it, and `mark` a dot on it. `valueLabel` is the sign with the value above the thumb. */
export type SliderParts = "label" | "slider" | "rail" | "track" | "thumb" | "mark" | "markLabel" | "valueLabel" | "helperText";
export interface SliderLook extends Omit<Look<"track" | "rail" | "thumb" | "valueLabel" | "label" | "error" | "helperText", SliderParts>, "contentPadding"> {}

export interface SliderFace extends SliderLook {
  color: ColorName;
  size: "small" | "medium";
  isVertical: boolean;
  enabled: boolean;
  track: "normal" | "inverted" | false;
  valueLabelDisplay: "auto" | "on" | "off";
  valueText: (value: number) => string;
  markLabels: ReadonlyMap<number, string>;
}

const THUMB = "data-m-thumb";
const VALUE = "data-m-value";
/** The thumb is told by the input before it that people are on it with the keyboard, and it shows its value to them and to the pointer. */
const useSliderCss = widgetCss("material-slider", [
  // The ends of the way are where the middle of a thumb can be, so a press may start a little before them.
  "[data-m-slider]::before{content:\"\";position:absolute;inset:0 -10px}[data-m-slider=vertical]::before{inset:-10px 0}",
  `[${THUMB}]::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:var(--m-thumb-shadow)}`,
  `[${THUMB}]::after{content:"";position:absolute;inset:calc(50% - 21px);border-radius:50%}`,
  `@media (hover:hover){[${THUMB}=on]:hover{box-shadow:0 0 0 8px var(--m-halo)}}`,
  `:focus-visible+*>[${THUMB}=on]{box-shadow:0 0 0 8px var(--m-halo)}`,
  `[${THUMB}][data-m-held]{box-shadow:0 0 0 14px var(--m-halo)}`,
  `[${VALUE}]{scale:0}[${VALUE}=on],[data-m-held]>[${VALUE}=auto],:focus-visible+*>*>[${VALUE}=auto]{scale:1}`,
  `@media (hover:hover){[${THUMB}]:hover>[${VALUE}=auto]{scale:1}}`,
  `[${VALUE}]::before{content:"";position:absolute;width:8px;height:8px;rotate:45deg;background:inherit;bottom:-4px;left:calc(50% - 4px)}`,
  `[data-m-slider=vertical] [${VALUE}]::before{bottom:auto;left:auto;top:calc(50% - 4px);inset-inline-end:-4px}`,
  "[data-m-slider]{--m-mark-label:30px}[data-m-slider=vertical]{--m-mark-label:36px}",
  "@media (pointer:coarse){[data-m-slider]{--m-mark-label:40px}[data-m-slider=vertical]{--m-mark-label:44px}}",
]);

const along = ({ isVertical }: SliderFace, length: string, thickness: number): ModifierChain => (isVertical ? Modifier.width(thickness).height(length) : Modifier.width(length).height(thickness));
const toneOf = ({ color, enabled, colors = {} }: SliderFace): string => (enabled ? colors.track ?? colorRole(color).main : Colors.grey400);
const line = (p: SliderFace, thickness: number, background: string): ModifierChain => along(p, "100%", thickness).css({ display: "block", "border-radius": "12px", "background-color": background });

/** Internal: the slider itself: its size, and room around it for fingers. `hasName` says that a name is above it. */
export const sliderPlace = (p: SliderFace, hasLabels: boolean, hasName: boolean): ModifierChain => {
  useSliderCss();
  const { isVertical, size, enabled } = p;
  const thickness = size === "small" ? 2 : 4;
  const room = `calc(${thickness}px + var(--m-slider-room))`;
  let m = Modifier.css({ cursor: enabled ? "pointer" : "default", "--m-halo": `color-mix(in srgb, ${toneOf(p)} 16%, transparent)`, "-webkit-tap-highlight-color": "transparent" })
    .attr("data-m-slider", isVertical ? "vertical" : "");
  m = isVertical ? m.css({ display: "inline-block", width: room, height: "100%" }) : m.css({ display: "block", height: room, width: "100%" });
  // Signs that never go away would cover the name.
  if (hasName && !isVertical && p.valueLabelDisplay === "on") m = m.css({ "margin-top": size === "small" ? "28px" : "34px" });
  if (hasLabels) m = m.css(isVertical ? { "margin-inline-end": "44px" } : { "margin-bottom": "20px" });
  return m;
};

const thumb = (p: SliderFace, { value, isDragging }: SliderThumb): void => {
  const { size, isVertical, enabled, colors = {}, parts = {}, shape = "50%", valueLabelDisplay } = p;
  const side = size === "small" ? 12 : 20;
  const tone = enabled ? colors.thumb ?? toneOf(p) : Colors.grey400;
  const look = Modifier.size(side).css({
    position: "relative", display: "flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0", "background-color": tone, "--m-thumb-shadow": size === "small" ? "none" : Shadows[2],
    // Its own part takes no pointer, and the slider listens to what bubbles up from here.
    "pointer-events": enabled ? "auto" : "none", [isVertical ? "margin-block" : "margin-inline"]: `-${side / 2}px`,
  }).borderRadius(shape).transition(createTransition("box-shadow", { duration: "shortest" })).then(forcedShape("knob")).attrs({ [THUMB]: enabled ? "on" : "", "data-m-held": isDragging ? "" : undefined });
  Element("span", { modifier: look.overrideWith(parts.thumb) }, () => {
    if (valueLabelDisplay === "off") return;
    const place: Record<string, string> = isVertical
      ? { top: "50%", "inset-inline-end": size === "small" ? "20px" : "30px", translate: "0 -50%", "transform-origin": "right center" }
      : { top: "-10px", translate: "0 -100%", "transform-origin": "bottom center" };
    const label = variantModifier("body2").css({
      position: "absolute", "z-index": "1", "white-space": "nowrap", "font-weight": "500", "background-color": colors.valueLabel ?? Colors.grey600, "border-radius": "2px", padding: size === "small" ? "0.25rem 0.5rem" : "0.25rem 0.75rem",
      display: "flex", "align-items": "center", "justify-content": "center", ...(size === "small" && { "font-size": "0.75rem" }), ...place,
    }).color("rgb(255 255 255/1)").transition(createTransition("scale", { duration: "shortest" })).attr(VALUE, valueLabelDisplay);
    Element("span", { modifier: label.overrideWith(parts.valueLabel), text: p.valueText(value) });
  });
};

const mark = (p: SliderFace, { value, isInside }: SliderMark): void => {
  const { isVertical, colors = {}, parts = {}, markLabels, track } = p;
  const isOnTrack = track === "inverted" ? !isInside : track !== false && isInside;
  const dot = Modifier.size(2).css({ "border-radius": "1px", "background-color": isOnTrack ? Colors.backgroundPaper : toneOf(p), opacity: isOnTrack ? "0.8" : "1", [isVertical ? "margin-block" : "margin-inline"]: "-1px" });
  Element("span", { modifier: dot.overrideWith(parts.mark) });
  const text = markLabels.get(value);
  if (text === undefined) return;
  const place: Record<string, string> = isVertical ? { "inset-inline-start": "var(--m-mark-label)", translate: "0 -50%", top: "0" } : { top: "var(--m-mark-label)", left: "0", translate: "-50% 0" };
  const label = variantModifier("body2").css({ position: "absolute", "white-space": "nowrap", ...place }).color(colors.label ?? (isOnTrack ? Colors.textPrimary : Colors.textSecondary));
  Element("span", { modifier: label.overrideWith(parts.markLabel), text });
};

/** Internal: everything that is drawn. The middle of a thumb goes to the very ends, so it has no length of its own. */
export const sliderSlots = (p: SliderFace, marks: readonly number[] | undefined, hasMarks: boolean): SliderSlots => {
  const { size, track, colors = {}, parts = {} } = p;
  const thickness = size === "small" ? 2 : 4;
  const tone = toneOf(p);
  const pale = lightDark(`color-mix(in srgb, ${tone} 38%, rgb(255 255 255/1))`, `color-mix(in srgb, ${tone} 50%, rgb(0 0 0/1))`);
  const rail = colors.rail ?? (track === "inverted" ? tone : `color-mix(in srgb, ${tone} 38%, transparent)`);
  return {
    thumbSize: 0, marks,
    track: () => Element("span", { modifier: line(p, thickness, rail).then(forcedShape(track === "inverted" ? "fill" : "rest")).overrideWith(parts.rail) }),
    // With its line it is a little thicker than the rail.
    fill: track === false ? undefined : () => {
      const color = track === "inverted" ? pale : tone;
      Element("span", { modifier: line(p, size === "small" ? 2 : 6, color).then(forcedShape(track === "inverted" ? "rest" : "fill")).overrideWith(parts.track) });
    },
    mark: hasMarks ? (state) => mark(p, state) : undefined,
    thumb: (state) => thumb(p, state),
  };
};
