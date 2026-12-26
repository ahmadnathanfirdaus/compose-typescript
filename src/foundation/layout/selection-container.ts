import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, splitArgs, type ContainerWidget, type WithTag } from "../element.ts";

const selectable = (value: "text" | "none", a: WithTag | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  Element(p.as ?? "div", { modifier: Modifier.css({ "user-select": value, "-webkit-user-select": value }).then(p.modifier) }, content);
};

/** Text inside can be selected. That is already so on the web; use it inside DisableSelection or something clickable. */
export const SelectionContainer: ContainerWidget<WithTag> = (a: WithTag | Content, b?: Content): void => selectable("text", a, b);

/** Text inside cannot be selected. Only for controls: people also select text to copy, translate, or hear it. */
export const DisableSelection: ContainerWidget<WithTag> = (a: WithTag | Content, b?: Content): void => selectable("none", a, b);
