import { Element, Modifier, widgetCss, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { slotLook, type SlotDefaults } from "../layout/slot.ts";
import { lookFor } from "../look/customize.ts";
import { LocalImageList } from "./image-list.ts";

export interface ImageListItemDefaults extends SlotDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { imageListItem: ImageListItemDefaults }
}
export interface ImageListItemProps extends WithTag, ImageListItemDefaults {
  /** How many columns it covers. Default: 1 */
  cols?: number;
  /** How many rows it covers. Default: 1 */
  rows?: number;
}

const ITEM = "data-m-image";
const useImageCss = widgetCss("material-image-list", [
  `[${ITEM}]>img,[${ITEM}]>picture>img{display:block;width:100%;height:100%;object-fit:cover}[${ITEM}=standard]>img,[${ITEM}=standard]>picture>img{height:auto;flex-grow:1}`,
  `[${ITEM}=woven]:nth-of-type(even){--m-image-height:70%}`,
]);

/** One place of an ImageList. The Image in it fills it, and an ImageListItemBar can lie over that. */
export const ImageListItem: ContainerWidget<ImageListItemProps> = (a: ImageListItemProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("imageListItem", props) };
  const { cols = 1, rows = 1 } = p;
  const { variant, gap, rowHeight } = LocalImageList.current;
  useImageCss();
  let m = Modifier.css({ display: variant === "standard" ? "flex" : "block", position: "relative", "list-style": "none" }).attr(ITEM, variant);
  if (variant === "standard") m = m.css({ "flex-direction": "column" });
  if (variant === "woven") m = m.css({ height: "var(--m-image-height,100%)", "align-self": "center" });
  else m = m.css({ height: rowHeight === "auto" ? "auto" : `${rowHeight * rows + gap * (rows - 1)}px` });
  m = variant === "masonry" ? m.css({ "margin-bottom": `${gap}px`, "break-inside": "avoid" }) : m.css({ "grid-column-end": `span ${cols}`, "grid-row-end": `span ${rows}` });
  Element(p.as ?? "li", { modifier: slotLook(m, p).overrideWith(p.modifier) }, content);
};
