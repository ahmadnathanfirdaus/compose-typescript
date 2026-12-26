import { key, Modifier, Element, type WithModifier, type PagerState } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { Text } from "../text/text.ts";
import { Colors, Typography } from "../theme/theme.ts";

export interface PagerIndicatorProps extends WithModifier {
  state: PagerState;
  /** Name of the button for one page, and the text shown when there are too many pages for dots. */
  label: (page: number, pageCount: number) => string;
  /** Most dots that fit. Defaults to 7. */
  maxDots?: number;
}
/** A dot for every page, which also goes there. */
export const PagerIndicator = (p: PagerIndicatorProps): void => {
  const { state, label, maxDots = 7 } = p;
  const { currentPage, pageCount } = state;
  if (pageCount > maxDots) {
    return Text(label(currentPage, pageCount), {
      as: "p", style: Typography.label, color: Colors.muted, textAlign: "center", modifier: Modifier.padding({ vertical: 12 }).css({ "font-variant-numeric": "tabular-nums" }).then(p.modifier),
    });
  }
  Element("ul", { modifier: Modifier.fillMaxWidth().css({ display: "flex", "justify-content": "center", "list-style": "none" }).then(p.modifier), attrs: { role: "list" } }, () => {
    for (let i = 0; i < pageCount; i++) {
      const page = i;
      key(page, () => Element("li", {}, () => Element("button", {
        modifier: dotButton, attrs: { type: "button", "aria-label": label(page, pageCount), "aria-current": page === currentPage ? "true" : null },
        on: { click: () => void state.animateScrollToPage(page) },
      }, () => Element("span", { modifier: (page === currentPage ? currentDot : dot).then(forcedShape(page === currentPage ? "fill" : "rest")) }))));
    }
  });
};
const dotButton = Modifier.size(44).css({ display: "grid", "place-items": "center", border: "0", background: "none", padding: "0", cursor: "pointer" });
const dot = Modifier.size(8).borderRadius("50%").background(Colors.controlOutline).transition("background 150ms ease, scale 150ms ease");
const currentDot = dot.background(Colors.primary).css({ scale: "1.3" });
