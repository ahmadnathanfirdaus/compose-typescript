import { layerAttachment, layerStyle, type GraphicsLayer } from "./graphics-layer.ts";
import { px, type Size } from "./units.ts";
import { SizeModifier } from "./size.ts";

/** Colors, borders, and other visual changes. */
export class AppearanceModifier extends SizeModifier {
  // Appearance
  background(v: string) { return this.css({ background: v }); }
  color(v: string) { return this.css({ color: v }); }
  border(width: Size, color: string, style = "solid") { return this.css({ border: `${px(width)} ${style} ${color}` }); }
  borderRadius(v: Size) { return this.css({ "border-radius": px(v) }); }
  shadow(v: string) { return this.css({ "box-shadow": v }); }
  alpha(v: number | string) { return this.css({ opacity: String(v) }); }
  /** Cuts off what sticks out. The shape is a corner size (Shapes.medium, "50%") or a CSS path: { path: "polygon(...)" }. */
  clip(shape?: Size | { path: string }) {
    if (typeof shape === "object") return this.css({ "clip-path": shape.path });
    return this.css({ overflow: "hidden", ...(shape !== undefined && { "border-radius": px(shape) }) });
  }
  transition(v = "all 150ms ease") { return this.css({ transition: v }); }
  offset(x: Size, y: Size) { return this.css({ translate: `${px(x)} ${px(y)}` }); }
  /** Clockwise, in degrees. */
  rotate(degrees: number) { return this.css({ rotate: `${degrees}deg` }); }
  scale(x: number, y = x) { return this.css({ scale: `${x} ${y}` }); }
  /** Blurs the element and everything in it. */
  blur(radius: Size) { return this.css({ filter: `blur(${px(radius)})` }); }
  /**
   * Moves, scales, rotates, and fades without affecting layout. For values that change every frame, pass a function:
   * the state it reads updates the element directly, without recomposition.
   *
   *   Modifier.graphicsLayer(() => ({ translationX: x.value, alpha: alpha.value }))
   */
  graphicsLayer(layer: GraphicsLayer | (() => GraphicsLayer)) {
    if (typeof layer !== "function") return this.css(layerStyle(layer));
    // The inline style is the first frame, in exported HTML too. After that the attachment writes it.
    return this.liveStyle("graphicsLayer", layer, () => layerStyle(layer())).attach(layerAttachment(layer));
  }

  /** Eases in on scroll. Simply visible when unsupported or when reduced motion is on. */
  revealOnScroll() { return this.attr("data-k-reveal", ""); }
}
