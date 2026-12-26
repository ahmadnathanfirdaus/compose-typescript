import { key, Modifier, Element, widgetCss, type ModifierChain, type Size, type WithModifier, type PagerState } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Text } from "../text/text.ts";
import { Colors, Motion, Shapes, Typography } from "../theme/theme.ts";

/** `indicator` is a dot, and `selected` the one of the page that is open. `shape` is their corner. */
export interface PagerIndicatorLook extends Look<"content" | "indicator" | "selected", "indicator"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { pagerIndicator: PagerIndicatorLook }
}

export interface PagerIndicatorProps extends WithModifier, PagerIndicatorLook {
  state: PagerState;
  /** Name of the button for one page, and the text shown when there are too many pages for dots. */
  label: (page: number, pageCount: number) => string;
  /** Most dots that fit. Defaults to 7. */
  maxDots?: number;
}

export interface DotLook {
  isCurrent: boolean;
  shape?: Size;
  color?: string;
  currentColor?: string;
}
/** Internal: the dot of a pager and of a carousel. The current one is wider, so it does not depend on its color alone. */
export const dotLook = ({ isCurrent, shape = `calc(${Shapes.extraSmall} / 2)`, color = Colors.controlOutline, currentColor = Colors.primaryText }: DotLook): ModifierChain =>
  Modifier.height(8).width(isCurrent ? 22 : 8).borderRadius(shape).background(isCurrent ? currentColor : color).then(forcedShape(isCurrent ? "fill" : "rest"))
    .transition(`width ${Motion.medium} ${Motion.standard}, background-color ${Motion.fast} ease-out`);

/** A dot for every page, which also goes there. */
export const PagerIndicator = (props: PagerIndicatorProps): void => {
  const p = { ...props, ...lookFor("pagerIndicator", props) };
  const { state, label, maxDots = 7, colors = {}, contentPadding } = p;
  const { currentPage, pageCount } = state;
  useDotCss();
  if (pageCount > maxDots) {
    return Text(label(currentPage, pageCount), {
      as: "p", style: { ...Typography.label, ...p.textStyle }, color: colors.content ?? Colors.muted, textAlign: "center",
      modifier: Modifier.padding(contentPadding ?? { vertical: 12 }).css({ "font-variant-numeric": "tabular-nums" }).then(p.modifier),
    });
  }
  const row = Modifier.fillMaxWidth().css({ display: "flex", "justify-content": "center", "list-style": "none" });
  Element("ul", { modifier: (contentPadding === undefined ? row : row.padding(contentPadding)).overrideWith(p.modifier), attrs: { role: "list" } }, () => {
    for (let i = 0; i < pageCount; i++) {
      const page = i;
      const isCurrent = page === currentPage;
      key(page, () => Element("li", { modifier: Modifier.css({ flex: "0 1 44px", "min-width": "28px" }) }, () => Element("button", {
        modifier: dotButton, attrs: { type: "button", "aria-label": label(page, pageCount), "aria-current": isCurrent ? "true" : null },
        on: { click: () => void state.animateScrollToPage(page) },
      }, () => Element("span", {
        modifier: dotLook({ isCurrent, shape: p.shape, color: colors.indicator, currentColor: colors.selected }).overrideWith(p.parts?.indicator),
      }))));
    }
  });
};
/** In contrast themes only the dot changes, not everything around it that can be pressed. */
export const useDotCss = widgetCss("dots", [
  "@media (forced-colors:active){[data-k-dot][data-k-dot][aria-current=true]{background:none!important}[data-k-dot][data-k-dot][aria-current=true]>*{background-color:Highlight!important}}",
]);
/** Internal: around a dot, large enough for a finger. */
export const dotButton = Modifier.attr("data-k-dot", "").height(44).fillMaxWidth().css({ display: "grid", "place-items": "center", border: "0", background: "none", padding: "0", cursor: "pointer", "border-radius": Shapes.small })
  .focus((m) => m.css({ "outline-offset": "-4px" }));
