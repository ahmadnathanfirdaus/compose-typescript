import { Alignment, Arrangement, Element, Modifier, Row, type Content, type ModifierChain, type SliderSlots } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import type { Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { asText, readableOn } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { holdsThumb, movesThumb, thumbLook, THUMB_DOWN } from "./thumb.ts";

/** `indicator` is the chosen part of the track, and `edge` the side of the thumb. */
export type SliderColors = "track" | "indicator" | "thumb" | "edge" | "mark" | "label" | "error";
/** `value` is the chosen value in words, next to the label. `shape` belongs to the thumb, and `textStyle` to both texts. */
export interface SliderLook extends Omit<Look<SliderColors, "track" | "indicator" | "thumb" | "mark" | "label" | "value" | "message">, "contentPadding"> {}

/** For every slider. */
export interface SliderMarks {
  /** A mark for every step, as long as there are no more than 50. */
  showSteps?: boolean;
  /** Marks at these values instead. */
  marks?: readonly number[];
}

/** Along the track, and across it. */
const THUMB = 18;
const WIDE = 28;
const LINE = 8;

const along = (m: ModifierChain, isVertical: boolean, length: string | number, thickness: number): ModifierChain =>
  (isVertical ? m.width(thickness).height(length) : m.width(length).height(thickness));

/** What people see of a slider, without its thumbs. */
export const sliderSlots = ({ colors = {}, parts = {}, showSteps, marks }: SliderLook & SliderMarks, isVertical = false): Pick<SliderSlots, "track" | "fill" | "mark" | "marks" | "thumbSize"> => {
  const { indicator } = colors;
  const track = along(sunken(colors.track ?? Colors.off, LINE / 2), isVertical, "100%", LINE).border(1, Colors.controlOutline).then(forcedShape("rest"));
  const filled = along(sunken(indicator ?? Colors.primary, LINE / 2), isVertical, "100%", LINE)
    .border(1, indicator ? asText(indicator) : Colors.primaryText).then(forcedShape("fill"));
  return {
    marks, thumbSize: THUMB,
    track: () => Element("span", { modifier: track.overrideWith(parts.track) }),
    fill: () => Element("span", { modifier: filled.overrideWith(parts.indicator) }),
    mark: showSteps || marks ? ({ isInside }) => {
      const color = colors.mark ?? (isInside ? (indicator ? readableOn(indicator) : Colors.onPrimary) : Colors.onSurface);
      Element("span", { modifier: Modifier.size(2).borderRadius(1).background(color).overrideWith(parts.mark) });
    } : undefined,
  };
};

export const sliderThumb = ({ colors = {}, parts = {}, shape = Shapes.extraSmall }: SliderLook, isDragging: boolean, isVertical = false, content?: Content): void => {
  const look = along(thumbLook({ color: colors.thumb, edge: colors.edge, shape, height: Sizes.edge }), isVertical, THUMB, WIDE).position("relative");
  Element("span", { modifier: (isDragging ? look.css(THUMB_DOWN) : look).overrideWith(parts.thumb) }, content);
};

/** The slider itself, which is as high as a button for the sake of fingers. With two thumbs, only the one that is dragged moves. */
export const sliderPlace = (enabled: boolean, isVertical = false, isRange = false): ModifierChain =>
  Modifier[isVertical ? "width" : "height"](Sizes.row).css({ display: "block", cursor: enabled ? "pointer" : "not-allowed" })
    .then((isRange ? holdsThumb : movesThumb)(Sizes.edge, enabled));

const digits = Modifier.css({ "font-variant-numeric": "tabular-nums" });
export const SliderText = (text: string, p: SliderLook, isValue = false): void => {
  const { colors = {}, parts = {} } = p;
  Text(text, { style: { ...Typography.label, ...p.textStyle }, color: colors.label, modifier: (isValue ? digits : Modifier).overrideWith(isValue ? parts.value : parts.label) });
};
/** The name on one side and the value on the other. */
export const SliderHead = (p: SliderLook & { label: string }, value: string, modifier: ModifierChain = Modifier): void => {
  Row({ modifier: Modifier.fillMaxWidth().then(modifier), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
    SliderText(p.label, p);
    SliderText(value, p, true);
  });
};
