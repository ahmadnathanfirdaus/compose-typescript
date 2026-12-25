import { emit, type Content } from "../../runtime/composer.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import type { TextStyle } from "../../style/theme.ts";
import { splitArgs, type ContainerWidget, type WithTag } from "../element.ts";

export interface TextProps extends WithTag {
  style?: TextStyle;
  color?: string;
  fontSize?: Size;
  fontWeight?: number;
  fontFamily?: string;
  fontStyle?: "normal" | "italic";
  /** "underline", "line-through", "none", or any CSS value. */
  textDecoration?: string;
  letterSpacing?: Size;
  /** A number is a multiple of the font size. */
  lineHeight?: number | string;
  textAlign?: "start" | "center" | "end";
  maxLines?: number;
  /** Reserves room for this many lines, so cards next to each other line up. */
  minLines?: number;
  /** What happens to text that does not fit. With maxLines the default is "ellipsis". */
  overflow?: "clip" | "ellipsis" | "visible";
  /** false keeps everything on one line. */
  softWrap?: boolean;
  /** false keeps the text from being selected, true allows it inside something where it is not. */
  selectable?: boolean;
}

/** How long text is cut off. An inline element has no size to cut at, so it becomes a block. */
const fitCss = ({ maxLines, minLines, overflow, softWrap }: TextProps): Record<string, string> => {
  const css: Record<string, string> = {};
  if (softWrap === false) {
    css["white-space"] = "nowrap";
    if (overflow && overflow !== "visible") Object.assign(css, { display: "block", "max-width": "100%", overflow: "hidden", "text-overflow": overflow });
  } else if (maxLines && (overflow ?? "ellipsis") === "ellipsis") {
    Object.assign(css, {
      display: "-webkit-box", "-webkit-box-orient": "vertical",
      "-webkit-line-clamp": String(maxLines), overflow: "hidden",
    });
  } else if (maxLines) {
    Object.assign(css, { display: "block", "max-height": `calc(${maxLines} * 1lh)`, overflow: overflow === "clip" ? "hidden" : "visible" });
  } else if (overflow && overflow !== "visible") {
    Object.assign(css, { display: "block", overflow: "hidden", "text-overflow": overflow });
  }
  if (minLines) Object.assign(css, { display: css.display ?? "block", "min-height": `calc(${minLines} * 1lh)` });
  return css;
};

const textModifier = (props: TextProps) => {
  const s: TextStyle = props.style ?? {};
  const fontSize = props.fontSize != null ? px(props.fontSize) : s.fontSize;
  const weight = props.fontWeight ?? s.fontWeight;
  const family = props.fontFamily ?? s.fontFamily;
  const lineHeight = props.lineHeight ?? s.lineHeight;
  const letterSpacing = props.letterSpacing != null ? px(props.letterSpacing) : s.letterSpacing;
  const css: Record<string, string> = { "overflow-wrap": "anywhere" };
  if (family) css["font-family"] = family;
  if (fontSize) css["font-size"] = fontSize;
  if (weight) css["font-weight"] = String(weight);
  if (lineHeight) css["line-height"] = String(lineHeight);
  if (letterSpacing) css["letter-spacing"] = letterSpacing;
  if (props.color) css.color = props.color;
  if (props.fontStyle) css["font-style"] = props.fontStyle;
  if (props.textDecoration) css["text-decoration"] = props.textDecoration;
  if (props.textAlign) css["text-align"] = props.textAlign;
  if (props.selectable !== undefined) {
    const select = props.selectable ? "text" : "none";
    Object.assign(css, { "user-select": select, "-webkit-user-select": select });
  }
  return Modifier.css(css).css(fitCss(props)).then(props.modifier);
};

/** Plain text. Use `as` for meaning: "h1", "p", "strong", "em", "time", and so on. */
export const Text = (text: string | number, props: TextProps = {}): void => {
  emit(props.as ?? "span", { ...textModifier(props).toProps(), text: String(text) });
};

/**
 * One paragraph of mixed text:
 *   RichText(() => { Text("Contact "); Link({ href: "/contact" }, () => Text("us")); });
 */
export const RichText: ContainerWidget<TextProps> = (a: TextProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  emit(p.as ?? "p", textModifier(p).toProps(), content);
};
