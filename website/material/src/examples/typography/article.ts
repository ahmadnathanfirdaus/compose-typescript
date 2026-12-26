import { Element, Modifier } from "compose-typescript";
import { Link, Typography } from "compose-typescript/material";

const Article = () => {
  Element("section", { modifier: Modifier.widthIn({ max: 480 }) }, () => {
    Typography("Repair day", { variant: "overline", color: "textSecondary" });
    // Large to look at, and a heading below that of the page.
    Typography("Bring your broken lamp", {
      variant: "h4",
      as: "h3",
      gutterBottom: true,
    });
    Typography({ gutterBottom: true }, () => {
      Typography("Every first Saturday, people who know how meet people who ");
      Typography("have to know", { as: "strong" });
      Typography(". Read ");
      Link({ href: "/components" }, () => Typography("what can be repaired"));
      Typography(".");
    });
    Typography("10 to 16, in the hall behind the library", {
      variant: "body2",
      color: "textSecondary",
    });
  });
};
export default Article;
