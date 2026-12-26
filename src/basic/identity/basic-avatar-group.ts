import { key } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

export interface BasicAvatarGroupProps extends WithModifier {
  /** What these people are together, for screen readers, e.g. "Members". */
  label: string;
  /** How many there are to draw. */
  count: number;
  /** How many people there are, when only the first of them are known. */
  total?: number;
  /** How many places there are at most before the "+3". One person alone is shown instead of a "+1". */
  max?: number;
  /** Keeps an avatar together with its place when the list changes, e.g. the name. */
  itemKey?: (index: number) => string | number;
  /** For each place, the last one with the "+3" included. `shown` is how many avatars there are. */
  itemModifier?: (index: number, shown: number) => ModifierChain;
  /** The "+3" at the end. Say the names of the others in there, for those who cannot see it. */
  more: (rest: number, shown: number) => void;
}

/** People that belong together, as a list, and how many more there are. `content` draws one of them. */
export const BasicAvatarGroup = (p: BasicAvatarGroupProps, content: (index: number) => void): void => {
  const { count, max = 4, itemKey = (index) => index, itemModifier } = p;
  const total = Math.max(p.total ?? 0, count);
  const shown = total <= max + 1 && count === total ? total : Math.min(max, count);
  Element("ul", { modifier: Modifier.css({ display: "flex" }).attrs({ role: "list", "aria-label": p.label }).then(p.modifier) }, () => {
    for (let i = 0; i < shown; i++) key(itemKey(i), () => Element("li", { modifier: itemModifier?.(i, shown) }, () => content(i)));
    if (total > shown) Element("li", { modifier: itemModifier?.(shown, shown) }, () => p.more(total - shown, shown));
  });
};
