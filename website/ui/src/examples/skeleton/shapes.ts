import { Arrangement, Column, Grid, Modifier } from "compose-typescript";
import {
  Skeleton, SkeletonCard, SkeletonListItem, SkeletonText,
} from "compose-typescript/ui";

const Shapes = () => {
  Grid({ columns: { base: 1, sm: 2 }, gap: 24 }, () => {
    SkeletonCard({ mediaHeight: 90, lines: 2 });
    Column(
      {
        verticalArrangement: Arrangement.spacedBy(20),
        horizontalAlignment: "stretch",
        modifier: Modifier.fillMaxWidth(),
      },
      () => {
        SkeletonListItem({ count: 2 });
        SkeletonText({ lines: 2 });
        Skeleton({ height: 40, width: "60%" });
      },
    );
  });
};
export default Shapes;
