import { emit, type Content } from "../../runtime/composer.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { splitArgs, type ContainerWidget, type WithModifier } from "../element.ts";

export interface ListProps extends WithModifier {
  /** CSS marker: "disc", "decimal", "none", or text such as '"→ "'. */
  marker?: string;
  gap?: Size;
}

const list = (tag: "ul" | "ol", fallback: string, p: ListProps, content?: Content) => {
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
