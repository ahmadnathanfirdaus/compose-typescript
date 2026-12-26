import { Modifier, Element, Icon, type Content, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { PRESSED } from "../look/relief.ts";
import { DropdownMenu } from "../overlay/dropdown-menu.ts";
import { Motion } from "../theme/theme.ts";
import { Button, type ButtonColors, type ButtonProps } from "./button.ts";
import { useJoinedCss } from "./button-group.ts";

/** The key and the arrow next to it look the same, so what is said here counts for both. `arrow` is that second key. */
export interface SplitButtonLook extends Look<ButtonColors, "icon" | "spinner" | "arrow"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { splitButton: SplitButtonLook }
}

export interface SplitButtonProps extends WithModifier, SplitButtonLook, Pick<ButtonProps, "variant" | "size" | "enabled" | "leadingIcon" | "loading" | "loadingLabel"> {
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
export const SplitButton = (props: SplitButtonProps, content: Content): void => {
  const p = { ...props, ...lookFor("splitButton", props) };
  const { variant, size, enabled, loading, shape, textStyle, contentPadding, colors, parts, menuExpanded: expanded, onMenuExpandedChange: setExpanded } = p;
  useJoinedCss();
  const key = { variant, size, shape, textStyle, colors };
  Element("div", { modifier: Modifier.position("relative").css({ display: "inline-flex", gap: "2px", "max-width": "100%" }).then(p.modifier) }, () => {
    Button({
      ...key, contentPadding, parts, enabled, loading, loadingLabel: p.loadingLabel, leadingIcon: p.leadingIcon, onClick: p.onClick,
      // The arrow keeps its place, so a long label has to give way.
      modifier: Modifier.css({ "flex-shrink": "1", "min-width": "0" }).attr("data-k-join", "end"),
    }, content);
    const arrow = Modifier.semantics(p.menuLabel).css({ "align-self": "stretch" })
      .attrs({ "data-k-join": "start", "aria-haspopup": "menu", "aria-expanded": String(expanded) });
    Button({
      ...key, contentPadding: { horizontal: 8 }, enabled: enabled !== false && !loading, onClick: () => setExpanded(!expanded),
      // Stays down for as long as its menu is open.
      modifier: (expanded && variant !== "text" ? arrow.css(PRESSED) : arrow).overrideWith(parts?.arrow),
    }, () => Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.rotate(expanded ? 180 : 0).transition(`rotate ${Motion.medium} ${Motion.standard}`) }));
    DropdownMenu({ expanded, onDismissRequest: () => setExpanded(false), label: p.menuLabel, align: "end" }, p.menu);
  });
};
