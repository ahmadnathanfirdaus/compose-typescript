import { emit, type Content } from "../../runtime/composer.ts";
import { Alignment, type AlignValue } from "../../style/arrangement.ts";
import { Modifier, type ModifierChain, type Size, px } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { splitArgs, type WithModifier, type WithTag } from "../element.ts";

export interface BoxProps extends WithTag {
  contentAlignment?: AlignValue;
}
interface BoxWidget {
  (props: BoxProps, content?: Content): void;
  (content: Content): void;
}
/** Children are stacked, like Box in Compose. */
export const Box: BoxWidget = (a: BoxProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const align = p.contentAlignment ?? Alignment.TopStart;
  const m = Modifier.css({
    display: "grid",
    "grid-template-areas": '"stack"',
    "align-items": align.block,
    "justify-items": align.inline,
  }).then(p.modifier).toProps();
  emit(p.as ?? "div", { ...m, classes: ["k-box", ...m.classes] }, content);
};

export const Spacer = (props: { modifier: ModifierChain }): void => {
  emit("div", props.modifier.css({ "flex-shrink": "0" }).toProps());
};

export const Divider = (props: WithModifier & { color?: string; thickness?: Size } = {}): void => {
  emit("hr", Modifier
    .css({ border: "0", "align-self": "stretch", "flex-shrink": "0" })
    .height(px(props.thickness ?? 1))
    .background(props.color ?? Colors.outline)
    .then(props.modifier)
    .toProps());
};
