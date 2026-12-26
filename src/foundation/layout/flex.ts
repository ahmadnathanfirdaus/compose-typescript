import { emit, type Content } from "../../runtime/composer.ts";
import { Alignment, type Arrangement } from "../../style/arrangement.ts";
import { Modifier, px } from "../../style/modifier.ts";
import { splitArgs, type ContainerWidget, type WithTag } from "../element.ts";

const flex = (direction: string, arrangement: Arrangement | undefined, align: string, p: WithTag, content?: Content) => {
  const modifier = Modifier.css({
    display: "flex",
    "flex-direction": direction,
    "align-items": align,
    ...(arrangement && { "justify-content": arrangement.justify }),
    ...(arrangement?.gap != null && { gap: px(arrangement.gap) }),
  }).then(p.modifier);
  emit(p.as ?? "div", modifier.toProps(), content);
};

export interface ColumnProps extends WithTag {
  verticalArrangement?: Arrangement;
  horizontalAlignment?: string;
}
/** Children below each other. */
export const Column: ContainerWidget<ColumnProps> = (a: ColumnProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  flex("column", p.verticalArrangement, p.horizontalAlignment ?? Alignment.Start, p, content);
};

export interface RowProps extends WithTag {
  horizontalArrangement?: Arrangement;
  verticalAlignment?: string;
  /** Wrap to a new line when out of space (FlowRow). */
  wrap?: boolean;
}
/** Children next to each other. */
export const Row: ContainerWidget<RowProps> = (a: RowProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const modifier = p.wrap ? Modifier.css({ "flex-wrap": "wrap" }).then(p.modifier) : p.modifier;
  flex("row", p.horizontalArrangement, p.verticalAlignment ?? Alignment.Top, { ...p, modifier }, content);
};
