import { Element, Link } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { textLink } from "../../../shared/article/inline.ts";
import { titled } from "../site.ts";

export const meta = { title: titled("Page not found") };

const NotFoundPage = () => {
  PageColumn({ title: "There is no page at this address", description: "It may have been renamed." }, () => {
    Element("p", {}, () => Link({ href: "/contents", modifier: textLink }, () => Text("List of all pages")));
  });
};
export default NotFoundPage;
