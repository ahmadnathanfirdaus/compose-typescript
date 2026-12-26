import { Element, Modifier } from "compose-typescript";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { PageList } from "../layout/page-list.ts";
import { titled } from "../site.ts";

export const meta = { title: titled("All pages"), description: "Every page about Compose Material for compose-typescript in one list." };

const ContentsPage = () => {
  PageColumn({ title: "All pages", description: "The guide first, and then the components by what they are for." }, () => {
    Element("nav", { modifier: Modifier.semantics("Every page").css({ "column-width": "17rem", "column-gap": "24px", "margin-inline": "-16px" }) }, () => PageList({ isRoomy: true }));
  });
};
export default ContentsPage;
