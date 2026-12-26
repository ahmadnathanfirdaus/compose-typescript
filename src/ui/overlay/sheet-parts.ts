import { remember, widgetCss, Modifier, Element, px, type SheetState, type Content, type ModifierChain, type Size, type WithModifier } from "../../framework.ts";
import { scrollStop, dragsSheet, SheetScroll } from "../../building-blocks/index.ts";
import type { Look } from "../look/customize.ts";
import { raised } from "../look/relief.ts";
import { edgeOf } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes, Spacing } from "../theme/theme.ts";
import { floatingLook, type FloatingColors } from "./popup-surface.ts";

export type SheetColors = FloatingColors | "handle";

/** Only the upper corners are round, because the rest is at the edge of the screen. */
export const topCorners = (shape: Size = Shapes.extraLarge): string => `${px(shape)} ${px(shape)} 0 0`;
/** The room around the content is not for the handle, so `contentPadding` goes to the part that scrolls. */
export const sheetLook = (p: Look<SheetColors, string>): ModifierChain =>
  Modifier.css({ display: "flex", "flex-direction": "column" })
    .then(floatingLook({ ...p, shape: undefined, contentPadding: undefined }, 0, topCorners(p.shape))).css({ overflow: "hidden" });
export const sheetPadding = (p: Look<SheetColors, string>): ModifierChain =>
  (p.contentPadding === undefined ? Modifier.padding({ horizontal: Spacing.extraLarge, bottom: "max(24px, env(safe-area-inset-bottom))" }) : Modifier.padding(p.contentPadding));

export interface SheetHandleProps extends WithModifier {
  /** What drags the sheet. */
  drag: ModifierChain;
  /** Name of the button for screen readers. Without it the handle only works for touch and the mouse. */
  label?: string;
  isExpanded: boolean;
  onClick: () => void;
  color?: string;
  /** For the grip itself. */
  look?: ModifierChain;
}

const handleArea = Modifier.css({ display: "grid", "place-items": "center", border: "0", padding: "0", background: "none", cursor: "grab", "flex-shrink": "0" })
  .fillMaxWidth().height(44).attr("data-k-grab", "");
// The whole width can be held, and the grip in the middle shows it.
const useGripCss = widgetCss("sheet-grip", [
  "[data-k-grab]:focus-visible{outline:none}[data-k-grab]:focus-visible>*{outline:2px solid var(--k-ring,CanvasText);outline-offset:3px}",
  "@media (hover:hover){[data-k-grab]:hover>*{--key-up:calc(var(--ui-sizes-edgeSmall) + 1px)!important}}[data-k-grab]:active{cursor:grabbing}[data-k-grab]:active>*{--key-up:0px!important}",
]);
const ridges = Modifier.width(17).height(6).css({ background: "repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 5px)" });

/** A key with ridges, because it is held and moved. Enter and the arrow keys do the same. */
export const SheetHandle = (p: SheetHandleProps): void => {
  useGripCss();
  const { label, color } = p;
  const face = raised({ height: Sizes.edgeSmall, shape: Shapes.extraSmall, contentColor: Colors.muted, ...(color && { color, edge: edgeOf(color), contentColor: "inherit" }) });
  const look = face.css({ display: "grid", "place-items": "center", cursor: "inherit" }).width(56).height(16).border(1, color ? "transparent" : Colors.outline);
  const grip = () => Element("span", { modifier: look.overrideWith(p.look), attrs: { "aria-hidden": "true" } }, () => Element("span", { modifier: ridges }));
  const modifier = handleArea.then(p.drag).then(p.modifier);
  if (!label) return Element("div", { modifier }, grip);
  Element("button", { modifier, attrs: { type: "button", "aria-label": label, "aria-expanded": String(p.isExpanded) }, on: { click: () => p.onClick() } }, grip);
};

/** The part that scrolls in a sheet that is always there. */
export const SheetBody = ({ state, modifier }: { state: SheetState; modifier: ModifierChain }, content: Content): void => {
  const scroll = remember(state, () => new SheetScroll(state, () => true));
  const below = state.currentValue === "partial" ? state.drag.anchors.partial ?? 0 : 0;
  Element("div", {
    modifier: Modifier.css({ flex: "1 1 auto", "min-height": "0", "overflow-y": "auto", "overscroll-behavior": "contain" })
      .then(scrollStop()).then(scroll.modifier),
  }, () => {
    Element("div", { modifier }, content);
    // The end of a partly opened sheet is below the screen, so there has to be room to scroll it into view.
    if (below) Element("div", { modifier: Modifier.style({ height: `${below}px` }), attrs: { "aria-hidden": "true" } });
  });
};

export const handleDrag = (state: SheetState): ModifierChain => dragsSheet(state, true);
