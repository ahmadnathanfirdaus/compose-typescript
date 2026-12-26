import { emit, Modifier, px, widgetCss, type Content, type Size, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Spacing } from "../theme/theme.ts";

/** `icon` is the color of the dots or numbers. */
export interface ListLook extends Look<"content" | "icon"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** BulletList and NumberedList. */
    list: ListLook;
  }
}
export interface ListProps extends WithModifier, ListLook {
  /** CSS marker: "disc", "decimal", "none", or text such as '"→ "'. */
  marker?: string;
  gap?: Size;
}

const MARKER = "--list-marker";
const useMarkerCss = widgetCss("list-marker", [`[data-k-list]>li::marker{color:var(${MARKER});font-variant-numeric:tabular-nums}`]);

const list = (tag: "ul" | "ol", fallback: string, props: ListProps, content?: Content) => {
  const p = { ...props, ...lookFor("list", props) };
  const marker = p.marker ?? fallback;
  useMarkerCss();
  let m = Modifier.css({ "list-style-type": marker, ...(marker !== "none" && { "padding-inline-start": "1.25em", [MARKER]: p.colors?.icon ?? Colors.muted }) })
    .css({ display: "grid", gap: px(p.gap ?? Spacing.small) }).attr("data-k-list", "");
  if (p.colors?.content) m = m.color(p.colors.content);
  emit(tag, m.overrideWith(lookModifier(p)).overrideWith(p.modifier).toProps(), content);
};

/** A list with dots. */
export const BulletList: ContainerWidget<ListProps> = (a: ListProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  list("ul", "disc", p, content);
};
/** A list with numbers. */
export const NumberedList: ContainerWidget<ListProps> = (a: ListProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  list("ol", "decimal", p, content);
};
