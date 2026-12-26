import { Modifier, Row } from "compose-typescript";
import { Colors, Shapes, Text } from "compose-typescript/ui";

const tag = Modifier.padding({ horizontal: 14, vertical: 8 })
  .background(Colors.surfaceVariant)
  .borderRadius(Shapes.small)
  .transition("background-color 150ms ease")
  .hover((m) => m.background(Colors.primaryContainer));

const Tags = () => {
  // From 640px on they stand next to each other with more room.
  Row(
    {
      wrap: true,
      modifier: Modifier.css({ gap: "6px" }).sm((m) => m.css({ gap: "14px" })),
    },
    () => {
      Text("Rice", { modifier: tag });
      Text("Coffee", { modifier: tag });
      Text("Salt", { modifier: tag.border(1, Colors.outline) });
    },
  );
};
export default Tags;
