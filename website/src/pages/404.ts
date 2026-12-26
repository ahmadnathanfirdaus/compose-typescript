import { Element, Link, Modifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { PageColumn } from "../article/article-page.ts";
import { textLink } from "../article/inline.ts";
import { Type } from "../theme/theme.ts";

export const meta = { title: "Page not found | compose-typescript" };

const NotFoundPage = () => {
  PageColumn({ title: "There is no page at this address", description: "It may have been renamed while these pages were rewritten." }, () => {
    Element("p", { modifier: Modifier.css({ "font-size": Type.body.fontSize, "line-height": "1.65", "font-family": Type.body.fontFamily }) }, () => {
      Text("The ");
      Link({ href: "/contents", modifier: textLink }, () => Text("list of all pages"));
      Text(" has everything that exists.");
    });
  });
};
export default NotFoundPage;
