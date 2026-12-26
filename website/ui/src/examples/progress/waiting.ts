import { Arrangement, Column, Modifier, Row } from "compose-typescript";
import {
  CircularProgressIndicator, LinearProgressIndicator,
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
    },
  );
};
export default Waiting;
