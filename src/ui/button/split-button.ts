import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";
import { Icon } from "../media/media.ts";
import { DropdownMenu } from "../overlay/dropdown-menu.ts";
import { Button, type ButtonProps } from "./button.ts";
import { useJoinedCss } from "./button-group.ts";

export interface SplitButtonProps extends WithModifier, Pick<ButtonProps, "variant" | "size" | "enabled" | "leadingIcon" | "loading" | "loadingLabel"> {
  /** The most used action. */
  onClick: () => void;
  menuExpanded: boolean;
  onMenuExpandedChange: (expanded: boolean) => void;
  /** Name of the arrow button and its menu, e.g. "More ways to send". */
  menuLabel: string;
  /** DropdownMenuItem()s with the other actions. */
  menu: Content;
}
/** One action with an arrow next to it for its variations. */
export const SplitButton = (p: SplitButtonProps, content: Content): void => {
  const { variant, size, enabled, loading, menuExpanded: expanded, onMenuExpandedChange: setExpanded } = p;
  useJoinedCss();
  Element("div", { modifier: Modifier.position("relative").css({ display: "inline-flex", gap: "2px" }).then(p.modifier) }, () => {
    Button({
      variant, size, enabled, loading, loadingLabel: p.loadingLabel, leadingIcon: p.leadingIcon, onClick: p.onClick,
      modifier: Modifier.attr("data-k-join", "end"),
    }, content);
    Button({
      variant, size, enabled: enabled !== false && !loading, onClick: () => setExpanded(!expanded),
      modifier: Modifier.padding({ horizontal: 10 }).semantics(p.menuLabel).css({ "align-self": "stretch" })
        .attrs({ "data-k-join": "start", "aria-haspopup": "menu", "aria-expanded": String(expanded) }),
    }, () => Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.rotate(expanded ? 180 : 0) }));
    DropdownMenu({ expanded, onDismissRequest: () => setExpanded(false), label: p.menuLabel, align: "end" }, p.menu);
  });
};
