import { px, sides, type Sides, type Size } from "./units.ts";
import { ModifierCore } from "./core.ts";

/** Size and spacing. */
export class SizeModifier extends ModifierCore {
  // Size
  width(v: Size) { return this.css({ width: px(v) }); }
  height(v: Size) { return this.css({ height: px(v) }); }
  size(v: Size) { return this.css({ width: px(v), height: px(v) }); }
  widthIn({ min, max }: { min?: Size; max?: Size }) {
    return this.css({ ...(min != null && { "min-width": px(min) }), ...(max != null && { "max-width": px(max) }) });
  }
  heightIn({ min, max }: { min?: Size; max?: Size }) {
    return this.css({ ...(min != null && { "min-height": px(min) }), ...(max != null && { "max-height": px(max) }) });
  }
  sizeIn({ minWidth, minHeight, maxWidth, maxHeight }: { minWidth?: Size; minHeight?: Size; maxWidth?: Size; maxHeight?: Size }) {
    return this.widthIn({ min: minWidth, max: maxWidth }).heightIn({ min: minHeight, max: maxHeight });
  }
  /** As wide as the content. Use align() for its place in the parent. */
  wrapContentWidth() { return this.width("fit-content"); }
  wrapContentHeight() { return this.height("fit-content"); }
  wrapContentSize() { return this.size("fit-content"); }
  /** Inside a Box: as large as the Box, without making it larger. Give the Box a size through its other children. */
  matchParentSize() { return this.size("100%").css({ contain: "size" }); }
  fillMaxWidth(fraction = 1) { return this.width(`${fraction * 100}%`); }
  fillMaxHeight(fraction = 1) { return this.height(`${fraction * 100}%`); }
  fillMaxSize() { return this.fillMaxWidth().fillMaxHeight(); }
  fillMaxScreen() { return this.fillMaxWidth().css({ "min-height": "100dvh" }); }
  weight(v = 1) { return this.css({ flex: `${v} 1 0`, "min-width": "0" }); }
  aspectRatio(v: number) { return this.css({ "aspect-ratio": String(v) }); }

  // Spacing
  padding(v: Size | Sides) { return this.css(sides("padding", v)); }
  margin(v: Size | Sides) { return this.css(sides("margin", v)); }
}
