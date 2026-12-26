import type { TextStyle } from "../../style/text-style.ts";

export interface TextLook {
  /** Merged with the style from ProvideTextStyle(): what is set here wins. */
  style?: TextStyle;
  /** The color from LocalContentColor by default. */
  color?: string;
  fontStyle?: "normal" | "italic";
  /** "underline", "line-through", "none", or any CSS value. */
  textDecoration?: string;
  textAlign?: "start" | "center" | "end";
}

export interface TextFit {
  maxLines?: number;
  /** Reserves room for this many lines, so cards next to each other line up. */
  minLines?: number;
  /** What happens to text that does not fit. With maxLines the default is "ellipsis". */
  overflow?: "clip" | "ellipsis" | "visible";
  /** false keeps everything on one line. */
  softWrap?: boolean;
  /** Breaks inside a word that is longer than the line, such as a link. */
  breakWords?: boolean;
  /** false keeps the text from being selected, true allows it inside something where it is not. */
  selectable?: boolean;
}

/** How long text is cut off. An inline element has no size to cut at, so it becomes a block. */
const fitCss = ({ maxLines, minLines, overflow, softWrap }: TextFit): Record<string, string> => {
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

export const styleCss = (s: TextStyle): Record<string, string> => ({
  ...(s.fontFamily && { "font-family": s.fontFamily }),
  ...(s.fontSize && { "font-size": s.fontSize }),
  ...(s.fontWeight && { "font-weight": String(s.fontWeight) }),
  ...(s.lineHeight && { "line-height": String(s.lineHeight) }),
  ...(s.letterSpacing && { "letter-spacing": s.letterSpacing }),
});

/** Only what is asked for, so text without options has no class. */
export const textCss = (p: TextLook & TextFit): Record<string, string> => {
  const css: Record<string, string> = { ...(p.breakWords && { "overflow-wrap": "anywhere" }), ...styleCss(p.style ?? {}) };
  if (p.color) css.color = p.color;
  if (p.fontStyle) css["font-style"] = p.fontStyle;
  if (p.textDecoration) css["text-decoration"] = p.textDecoration;
  if (p.textAlign) css["text-align"] = p.textAlign;
  if (p.selectable !== undefined) {
    const select = p.selectable ? "text" : "none";
    Object.assign(css, { "user-select": select, "-webkit-user-select": select });
  }
  return { ...css, ...fitCss(p) };
};
