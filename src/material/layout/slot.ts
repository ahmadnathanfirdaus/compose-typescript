import { Element, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look, type MaterialComponents } from "../look/customize.ts";
import { contrastTextOn } from "../theme/tones.ts";

/** What a part of a component has that is only a place for others: the content of a card, the buttons of a dialog. */
export interface SlotDefaults extends Look<"container" | "content" | "border"> {}
/** Rows of buttons. */
export interface ActionsDefaults extends SlotDefaults {
  /** The buttons touch each other. */
  disableSpacing?: boolean;
}

/** Internal: its colors, corners, text, and room, on top of what it looks like by itself. */
export const slotLook = (m: ModifierChain, p: SlotDefaults): ModifierChain => {
  const { container, content = container && contrastTextOn(container), border } = p.colors ?? {};
  if (container) m = m.css({ "background-color": container });
  if (content) m = m.color(content);
  if (border) m = m.border(1, border);
  return m.overrideWith(lookModifier(p));
};
/** Internal: a component that is one element around its content. `lookOf` is called while composing. */
export const slot = <P extends SlotDefaults>(name: keyof MaterialComponents, lookOf: (p: P & WithTag) => ModifierChain): ContainerWidget<P & WithTag> => (a: (P & WithTag) | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...(lookFor(name, props as never) as P) };
  Element(p.as ?? "div", { modifier: slotLook(lookOf(p), p).overrideWith(p.modifier) }, content);
};
