import { Arrangement, Column, Modifier, Row } from "compose-typescript";
import {
  CircularProgressIndicator, LinearProgressIndicator, Skeleton, SkeletonAvatar,
  SkeletonText,
} from "compose-typescript/ui";

const Waiting = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(20),
      horizontalAlignment: "stretch",
    },
    () => {
      LinearProgressIndicator({
        label: "Upload",
        progress: 0.6,
        valueText: "3 of 5 files",
      });
      LinearProgressIndicator({ label: "Connecting" });
      Row({ horizontalArrangement: Arrangement.spacedBy(20) }, () => {
        CircularProgressIndicator({ label: "Loading" });
        CircularProgressIndicator({ label: "Storage used", progress: 0.35 });
      });
      // Shapes in the size of what is coming, so nothing moves when it arrives.
      Row({ horizontalArrangement: Arrangement.spacedBy(14) }, () => {
        SkeletonAvatar();
        SkeletonText({ lines: 2, modifier: Modifier.weight(1) });
      });
      Skeleton({ height: 80 });
    },
  );
};
export default Waiting;
