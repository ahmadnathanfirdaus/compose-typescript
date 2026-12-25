import { Modifier } from "../../style/modifier.ts";
import { RichText, Text, type TextProps } from "../text/text.ts";
import { findMatches } from "./search-text.ts";

export interface HighlightedTextProps extends TextProps {
  query: string;
}
const match = Modifier.css({ background: "none", color: "inherit", "font-weight": "700" });

/** Text with the words someone searched for in bold. */
export const HighlightedText = (text: string, p: HighlightedTextProps): void => {
  const { query, ...look } = p;
  const matches = findMatches(text, query);
  if (!matches.length) return Text(text, look);
  const letters = [...text];
  RichText({ as: "span", ...look }, () => {
    let at = 0;
    for (const [start, end] of matches) {
      if (start > at) Text(letters.slice(at, start).join(""));
      Text(letters.slice(start, end).join(""), { as: "mark", modifier: match });
      at = end;
    }
    if (at < letters.length) Text(letters.slice(at).join(""));
  });
};
