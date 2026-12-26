import { Element, Modifier, widgetCss, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { LocalList } from "../list/local-list.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, spacing } from "../theme/theme.ts";

export interface DividerDefaults extends Look<"border" | "content", "wrapper"> {
  /** "inset" starts where the text of a list with avatars does, and "middle" has room at both ends. Default: "fullWidth" */
  variant?: "fullWidth" | "inset" | "middle";
  /** Where the content is along the line. Default: "center" */
  textAlign?: "start" | "center" | "end";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { divider: DividerDefaults }
}
export interface DividerProps extends WithModifier, DividerDefaults {
  /** Default: "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** For a vertical one in a row: as high as the row. Otherwise it is as high as the element around it, which then needs a height. */
  flexItem?: boolean;
}

const DIVIDER = "data-m-divider";
const useDividerCss = widgetCss("material-divider", [
  `[${DIVIDER}]::before,[${DIVIDER}]::after{content:"";align-self:center;border:0 solid var(--m-line)}`,
  `[${DIVIDER}=horizontal]::before,[${DIVIDER}=horizontal]::after{width:var(--m-side,100%);border-top-width:thin}`,
  `[${DIVIDER}=vertical]::before,[${DIVIDER}=vertical]::after{height:100%;border-inline-start-width:thin}`,
  `[${DIVIDER}-text=start]::before,[${DIVIDER}-text=end]::after{--m-side:10%}[${DIVIDER}-text=start]::after,[${DIVIDER}-text=end]::before{--m-side:90%}`,
]);

const placeOf = ({ variant, flexItem }: DividerProps, isVertical: boolean): ModifierChain => {
  let m = Modifier.margin(0).css({ "flex-shrink": "0" });
  if (isVertical) m = m.height("100%");
  if (flexItem) m = m.css({ "align-self": "stretch", height: "auto" });
  if (variant === "inset") m = m.css({ "margin-inline-start": "72px" });
  if (variant === "middle") m = m.margin(isVertical ? { vertical: spacing(1) } : { horizontal: spacing(2) });
  return m;
};

/**
 * A thin line between things, with words in the middle of it where there is content: `Divider({}, () => Typography("or"))`. Inside of a
 * List it is an item that screen readers skip.
 */
export const Divider = (props: DividerProps = {}, content?: Content): void => {
  const p = { ...props, ...lookFor("divider", props) };
  const { orientation = "horizontal", colors = {}, textAlign = "center" } = p;
  const isVertical = orientation === "vertical";
  const place = placeOf(p, isVertical);
  const line = colors.border ?? Colors.divider;
  const isItem = LocalList.current.holdsItems;
  if (!content) {
    const m = place.css({ border: `0 solid ${line}`, [isVertical ? "border-inline-end-width" : "border-bottom-width"]: "thin" });
    return Element(isItem ? "li" : "hr", { modifier: m.overrideWith(p.modifier), attrs: isItem ? { "aria-hidden": "true" } : { "aria-orientation": isVertical ? "vertical" : null } });
  }
  useDividerCss();
  let m = place.css({ display: "flex", "text-align": "center", "--m-line": line }).attrs({ [DIVIDER]: orientation, [`${DIVIDER}-text`]: isVertical ? undefined : textAlign });
  if (isVertical) m = m.css({ "flex-direction": "column" });
  if (colors.content) m = m.color(colors.content);
  const room = `calc(${spacing(1)} * 1.2)`;
  Element(isItem ? "li" : "div", { modifier: m.overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle })).overrideWith(p.modifier) }, () => {
    Element("div", { modifier: Modifier.css({ display: "inline-block", "white-space": "nowrap" }).padding(p.contentPadding ?? (isVertical ? room : { horizontal: room })).overrideWith(p.parts?.wrapper) }, content);
  });
};
