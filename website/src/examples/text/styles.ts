import { Arrangement, Column, Modifier } from "compose-typescript";
import { Colors, Text, Typography } from "compose-typescript/ui";

const Styles = () => {
  Column(
    {
      verticalArrangement: Arrangement.spacedBy(10),
      modifier: Modifier.fillMaxWidth(),
    },
    () => {
      Text("Harbor opens again", { as: "h3", style: Typography.headlineSmall });
      Text("From Monday, ferries leave every hour.", {
        style: Typography.bodyLarge,
      });
      Text("Tickets are sold on board.", {
        style: Typography.bodySmall,
        color: Colors.muted,
      });
      Text(
        "A line with maxLines ends in three dots when there is no more room for it.",
        { maxLines: 1, modifier: Modifier.widthIn({ max: 320 }) },
      );
    },
  );
};
export default Styles;
