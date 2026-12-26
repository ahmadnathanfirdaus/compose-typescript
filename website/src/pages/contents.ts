import { Grid, Modifier } from "compose-typescript";
import { PageColumn } from "../../shared/article/article-page.ts";
import { PageTree } from "../layout/page-tree.ts";

export const meta = { title: "All pages | compose-typescript", description: "Every page of the compose-typescript documentation in one list." };

const ContentsPage = () => {
  PageColumn({ title: "All pages", description: "In the order in which they build on each other." }, () => {
    Grid({ as: "nav", columns: { base: 1, sm: 2, lg: 3 }, gap: 24, modifier: Modifier.semantics("Every page").css({ "align-items": "start" }) }, () => PageTree({ isRoomy: true }));
  });
};
export default ContentsPage;
