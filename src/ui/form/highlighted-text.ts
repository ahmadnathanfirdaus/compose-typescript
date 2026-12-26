import { Modifier, findMatches } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { RichText, Text, type TextProps } from "../text/text.ts";

/** `match` is what was searched for. */
export interface HighlightedTextLook extends Pick<Look<"content" | "match", "match">, "colors" | "parts" | "textStyle"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { highlightedText: HighlightedTextLook }
}
export interface HighlightedTextProps extends TextProps, HighlightedTextLook {
  query: string;
}
const mark = Modifier.css({ background: "none", color: "inherit", "font-weight": "700" });

/** Text with the words someone searched for in bold. */
export const HighlightedText = (text: string, props: HighlightedTextProps): void => {
  const { query, colors = {}, parts = {}, textStyle, ...rest } = { ...props, ...lookFor("highlightedText", props) };
  const look: TextProps = { ...rest, color: rest.color ?? colors.content, style: { ...textStyle, ...rest.style } };
  const matches = findMatches(text, query);
  if (!matches.length) return Text(text, look);
  const letters = [...text];
  const modifier = (colors.match ? mark.color(colors.match) : mark).overrideWith(parts.match);
  RichText({ as: "span", ...look }, () => {
    let at = 0;
    for (const [start, end] of matches) {
      if (start > at) Text(letters.slice(at, start).join(""));
      Text(letters.slice(start, end).join(""), { as: "mark", modifier });
      at = end;
    }
    if (at < letters.length) Text(letters.slice(at).join(""));
  });
};
