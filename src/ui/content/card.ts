import { Alignment, Modifier, px, widgetCss, type Arrangement, type Content, type ModifierChain, type Sides, type Size } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, withModifierColor, type Look } from "../look/customize.ts";
import { heldDown, plate, PRESSED, raised } from "../look/relief.ts";
import { selectedContentOf } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes, Spacing } from "../theme/theme.ts";
import { shadowOf } from "./elevation.ts";
import { emitSurface, surfaceColors, type SurfaceProps } from "./surface.ts";

export type CardVariant = "filled" | "elevated" | "outlined";
/** `edge` is there when the card is a button. `selected` and `selectedContent` are the colors of a chosen one. */
export interface CardLook extends Look<"container" | "content" | "border" | "edge" | "selected" | "selectedContent"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { card: CardLook }
}
export interface CardProps extends Omit<SurfaceProps, "colors">, CardLook {
  /** "filled" is a plate on the page. "elevated" is lighter, for a card on another one. "outlined" has a line and the color of the page. */
  variant?: CardVariant;
  /** Use 0 for content that touches the edges, such as a picture, together with Modifier.clip(). */
  contentPadding?: Size | Sides;
  verticalArrangement?: Arrangement;
  horizontalAlignment?: string;
}

const LOOK: Record<CardVariant, { color: string; border?: string }> = {
  filled: { color: Colors.surface },
  elevated: { color: Colors.surfaceRaised },
  outlined: { color: Colors.background, border: Colors.outline },
};

/** Browsers say that everything around a pressed button is pressed too. The card stays up then. */
const useCardCss = widgetCss("card", [
  `[data-k-card]:has(:is(a,button,input,select,textarea,label,summary,[role=button]):active){--key-up:${Sizes.edge}!important}`,
]);

const lookOf = (p: CardProps): ModifierChain => {
  const { color, border: line } = LOOK[p.variant ?? "filled"];
  const { container, content, border = line ? { width: 1, color: line } : undefined } = surfaceColors(p, color);
  const { colors = {}, enabled = true } = p;
  const shadow = shadowOf(p.shadowElevation);
  if (p.href === undefined && !p.onClick) {
    const m = plate(container).then(border ? Modifier.border(border.width, border.color) : undefined).then(shadow ? Modifier.shadow(shadow) : undefined);
    return content ? m.color(content) : m;
  }
  useCardCss();
  const isOwn = container !== color;
  let m = raised({ color: container, contentColor: content, edge: colors.edge ?? (isOwn ? undefined : Colors.keyEdge), shape: Shapes.medium, shadow })
    .border(border?.width ?? 1, border?.color ?? "transparent").attr("data-k-card", "");
  // The one that is chosen stays down, like a toggle button. The line can be seen where the tint cannot.
  if (p.selected) m = m.overrideWith(heldDown(colors.selected ?? Colors.selected, selectedContentOf(colors, Colors.onSurface)).css({ "border-color": colors.border ?? Colors.primaryText }));
  return enabled ? m : m.overrideWith(Modifier.css({ ...PRESSED, cursor: "not-allowed", opacity: "0.5" }));
};

/**
 * Content that belongs together, in a Column. Set `as` for its meaning, e.g. "article". With onClick or href the whole card is a key
 * that stands out and goes down, and with `selected` it stays down.
 */
export const Card: ContainerWidget<CardProps> = (a: CardProps | Content, b?: Content): void => {
  const [given, content] = splitArgs(a, b);
  const p = withModifierColor({ ...given, ...lookFor("card", given) });
  const { verticalArrangement: arrangement, contentPadding = Spacing.large } = p;
  const layout = Modifier.css({
    display: "flex", "flex-direction": "column", "align-items": p.horizontalAlignment ?? Alignment.Start,
    ...(arrangement && { "justify-content": arrangement.justify }), ...(arrangement?.gap != null && { gap: px(arrangement.gap) }),
  });
  emitSurface(p, layout.then(lookOf(p)).overrideWith(lookModifier({ ...p, contentPadding })), content);
};
