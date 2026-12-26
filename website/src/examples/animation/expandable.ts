import {
  Arrangement, Column, ExpandableContent, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Colors, Shapes, Text } from "compose-typescript/ui";

const Hint = () => {
  const hint = remember(() => mutableStateOf<string | null>(null));
  const text = hint.value;
  const toggle = () => {
    hint.value = text ? null : "Water it once a week, and less in winter.";
  };
  Column({
    modifier: Modifier.fillMaxWidth(),
    horizontalAlignment: "stretch",
    verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    Button(
      { variant: "outlined", onClick: toggle },
      () => Text(text ? "Hide the hint" : "Show a hint"),
    );
    ExpandableContent(text !== null, () => Text(text!), {
      modifier: Modifier.padding(16)
        .background(Colors.surfaceVariant)
        .borderRadius(Shapes.small),
    });
    Text("What is below moves along.");
  });
};
export default Hint;
