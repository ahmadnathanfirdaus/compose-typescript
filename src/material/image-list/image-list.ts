import { CompositionLocalProvider, compositionLocalOf, Element, Modifier, type Content, type WithTag } from "../../framework.ts";
import { scrollStop, splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { responsive, type Responsive } from "../layout/responsive.ts";
import { slotLook, type SlotDefaults } from "../layout/slot.ts";
import { lookFor } from "../look/customize.ts";

export type ImageListVariant = "standard" | "quilted" | "woven" | "masonry";
export interface ImageListDefaults extends SlotDefaults {
  /**
   * "standard" has pictures of one size, "quilted" some that cover several places, "woven" smaller ones in between, and "masonry"
   * pictures as high as they are, down one column after the other. Default: "standard"
   */
  variant?: ImageListVariant;
  /** How many columns, also per width of the screen: `{ xs: 2, md: 4 }`. Default: 2 */
  cols?: Responsive<number>;
  /** Room between the pictures, in px. Default: 4 */
  gap?: number;
  /** How high one place is, in px. "auto" follows the pictures. Default: "auto" */
  rowHeight?: number | "auto";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { imageList: ImageListDefaults }
}
export interface ImageListProps extends WithTag, ImageListDefaults {
  /** What the pictures are together, for screen readers. */
  contentDescription?: string;
}
export const LocalImageList = compositionLocalOf<Required<Pick<ImageListDefaults, "variant" | "gap" | "rowHeight">>>(() => ({ variant: "standard", gap: 4, rowHeight: "auto" }));

/**
 * Pictures in columns:
 *
 *   ImageList({ cols: 3, rowHeight: 164, contentDescription: "Photos of the trip" }, () => {
 *     for (const photo of photos) key(photo.src, () => ImageListItem(() => Image({ src: photo.src, contentDescription: photo.alt })));
 *   });
 */
export const ImageList: ContainerWidget<ImageListProps> = (a: ImageListProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("imageList", props) };
  const { as = "ul", variant = "standard", cols = 2, gap = 4, rowHeight = "auto" } = p;
  const isMasonry = variant === "masonry";
  const m = Modifier.margin(0).padding(0).css({ "list-style": "none", "overflow-y": "auto", ...(isMasonry ? { display: "block", "column-gap": `${gap}px` } : { display: "grid", gap: `${gap}px` }) })
    .then(responsive(cols, (count): Record<string, string> => (isMasonry ? { "column-count": String(count) } : { "grid-template-columns": `repeat(${count}, 1fr)` })))
    .then(scrollStop());
  Element(as, { modifier: slotLook(m, p).attrs({ role: as === "ul" ? "list" : undefined, "aria-label": p.contentDescription }).overrideWith(p.modifier) }, () => {
    CompositionLocalProvider([LocalImageList.provides({ variant, gap, rowHeight })], content!);
  });
};
