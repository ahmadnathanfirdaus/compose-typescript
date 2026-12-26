import { key } from "compose-typescript";
import {
  Divider, Stack, Typography, type TypographyVariant,
} from "compose-typescript/material";

const STYLES: [TypographyVariant, string][] = [
  ["h1", "h1"], ["h2", "h2"], ["h3", "h3"], ["h4", "h4"], ["h5", "h5"], ["h6", "h6"],
  ["subtitle1", "subtitle1, for a line below a title"],
  ["subtitle2", "subtitle2, the same and smaller"],
  ["body1", "body1, for text that people read"],
  ["body2", "body2, for text in components"],
  ["button", "button"],
  ["caption", "caption, below a picture"],
  ["overline", "overline"],
];

const Styles = () => {
  Stack({ spacing: 1 }, () => {
    for (const [variant, text] of STYLES) key(variant, () => {
      // Only samples, so none of them is a heading of this page.
      Typography(text, { variant, as: "div", noWrap: true });
      if (variant === "h6") Divider();
    });
  });
};
export default Styles;
