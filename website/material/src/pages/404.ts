import { Element } from "compose-typescript";
import { Link, Typography } from "compose-typescript/material";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { titled } from "../site.ts";

export const meta = { title: titled("Page not found") };

const NotFoundPage = () => {
  PageColumn({ title: "There is no page at this address", description: "It may have been renamed." }, () => {
    Element("p", {}, () => Link({ href: "/contents" }, () => Typography("List of all pages")));
  });
};
export default NotFoundPage;
