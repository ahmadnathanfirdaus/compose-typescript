import { Element, Link, Modifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { PageColumn } from "../../shared/article/article-page.ts";
import { textLink } from "../../shared/article/inline.ts";
import { SiteLink } from "../../shared/article/site-link.ts";
import { Type } from "../../shared/theme.ts";

export const meta = { title: "Page not found | compose-typescript" };

const NotFoundPage = () => {
  PageColumn({ title: "There is no page at this address", description: "It may have been renamed. Components with a look are on the sites of the two design systems since version 0.2." }, () => {
    Element("p", { modifier: Modifier.css({ "font-size": Type.body.fontSize, "line-height": "1.65", "font-family": Type.body.fontFamily }) }, () => {
      Text("The ");
      Link({ href: "/contents", modifier: textLink }, () => Text("list of all pages"));
      Text(" has everything about the framework, and ");
      SiteLink({ href: "ui:/components", modifier: textLink }, () => Text("this one"));
      Text(" the components of Compose UI. Those of Compose Material are ");
      SiteLink({ href: "material:/components", modifier: textLink }, () => Text("here"));
      Text(".");
    });
  });
};
export default NotFoundPage;
