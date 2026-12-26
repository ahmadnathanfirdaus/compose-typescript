import { Element, Modifier, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { spacing, Widths } from "../theme/theme.ts";

export type ContainerWidth = keyof typeof Widths;
export interface ContainerDefaults extends Look {
  /** The widest it gets: 444, 600, 900, 1200, or 1536px, or any CSS width. false never stops growing. Default: "lg" */
  maxWidth?: ContainerWidth | false | (string & {});
  /** As wide as the last breakpoint that the screen has reached, so there are only a few widths to design for. */
  fixed?: boolean;
  /** No room at the left and right. */
  disableGutters?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { container: ContainerDefaults }
}
export interface ContainerProps extends WithTag, ContainerDefaults {}

const widthOf = (name: string): string => Widths[name as ContainerWidth] ?? name;

/** The middle of the page, with room at both sides and a largest width. */
export const Container: ContainerWidget<ContainerProps> = (a: ContainerProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("container", props) };
  let m = Modifier.css({ display: "block", width: "100%", "margin-left": "auto", "margin-right": "auto" });
  if (!p.disableGutters) m = m.padding({ horizontal: spacing(2) }).sm((at) => at.padding({ horizontal: spacing(3) }));
  const { maxWidth = "lg" } = p;
  const limit = maxWidth === false ? undefined : widthOf(maxWidth);
  if (p.fixed) {
    for (const screen of ["sm", "md", "lg", "xl"] as const) {
      m = m[screen]((at) => at.widthIn({ max: limit ? `min(${Widths[screen]}, ${limit})` : Widths[screen] }));
    }
  } else if (limit) m = m.widthIn({ max: limit });
  Element(p.as ?? "div", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};
