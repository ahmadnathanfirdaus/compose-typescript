import { Element, mix, Modifier, type Content, type ModifierChain, type Size } from "../../framework.ts";
import { trayKey } from "../look/relief.ts";
import { contentOn } from "../overlay/content-on.ts";
import { edgeOf } from "../theme/color-from-accent.ts";
import { Colors, Shapes } from "../theme/theme.ts";

/** `selected` is the key below the one that is open, and `edge` and `border` belong to it. */
export type PlaceColors = "content" | "selected" | "selectedContent" | "edge" | "border";
type Given = { readonly [K in PlaceColors]?: string };

const PLAIN = { selected: Colors.key, selectedContent: Colors.onSurface, edge: Colors.keyEdge };
const ACCENT = { selected: Colors.primary, selectedContent: Colors.onPrimary, edge: Colors.primaryEdge };
const over = (percent: number): string => mix("currentColor", percent, "transparent");
/** Shows on every surface, because it is a tint of the text. */
export const OVER = over(9);

export interface PlaceOptions {
  colors?: Given;
  /** With the accent as the color of the key. */
  isAccent?: boolean;
  shape?: Size;
}
/**
 * One of several places to be, for tabs, bars, rails, and drawers alike: where you are is a key that stands out, and the
 * rest lies flat. So it can be seen without color too.
 */
export const placeLook = (isSelected: boolean, { colors = {}, isAccent, shape = Shapes.small }: PlaceOptions): ModifierChain => {
  const { content, selected, border } = colors;
  if (!isSelected) {
    const rest = trayKey({ selected: false, shape }).hover((m) => m.background(OVER)).active((m) => m.background(over(16)));
    return content ? rest.overrideWith(Modifier.color(content)) : rest;
  }
  const usual = isAccent ? ACCENT : PLAIN;
  const fits = selected ? { selectedContent: selected === "transparent" ? usual.selectedContent : contentOn(selected), edge: edgeOf(selected) } : usual;
  const { selectedContent = fits.selectedContent, edge = fits.edge } = colors;
  const key = trayKey({ selected: true, color: selected ?? usual.selected, contentColor: selectedContent, edge, shape });
  return border ? key.border(1, border) : key;
};

/** The icon of the place where people are has the accent, unless the key has other colors than usual. */
export const PlaceIcon = (isSelected: boolean, colors: Given & { readonly icon?: string }, icon: Content, look?: ModifierChain): void => {
  const color = colors.icon ?? (colors.selected || colors.selectedContent ? "inherit" : Colors.primaryText);
  Element("span", { modifier: Modifier.css({ display: "grid" }).color(isSelected ? color : "inherit").overrideWith(look) }, icon);
};
