import { Grid, Modifier } from "compose-typescript";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { PageList } from "../layout/page-list.ts";
import { titled } from "../site.ts";

export const meta = { title: titled("All pages"), description: "Every page about Compose UI for compose-typescript in one list." };

const ContentsPage = () => {
  PageColumn({ title: "All pages", description: "The guide first, and then the components by what they are for." }, () => {
    Grid({ as: "nav", columns: { base: 1, sm: 2, lg: 3 }, gap: 24, modifier: Modifier.semantics("Every page").css({ "align-items": "start" }) }, () => PageList({ isRoomy: true }));
  });
};
export default ContentsPage;
