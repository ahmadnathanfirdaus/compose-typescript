import { emit, Modifier, px, type Content, type Size, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { useUiTheme } from "../theme/theme.ts";

export interface ListProps extends WithModifier {
  /** CSS marker: "disc", "decimal", "none", or text such as '"→ "'. */
  marker?: string;
  gap?: Size;
}

const list = (tag: "ul" | "ol", fallback: string, p: ListProps, content?: Content) => {
  useUiTheme();
  const marker = p.marker ?? fallback;
  emit(tag, Modifier
    .css({ "list-style-type": marker, ...(marker !== "none" && { "padding-inline-start": "1.25em" }) })
    .css({ display: "grid", gap: px(p.gap ?? 8) })
    .then(p.modifier)
    .toProps(), content);
};

export const BulletList: ContainerWidget<ListProps> = (a: ListProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  list("ul", "disc", p, content);
};
export const NumberedList: ContainerWidget<ListProps> = (a: ListProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  list("ol", "decimal", p, content);
};
