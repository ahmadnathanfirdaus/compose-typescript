import {
  Arrangement, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import { Button, FilterChip, Shapes, Text } from "compose-typescript/ui";

const Changed = () => {
  const isTea = remember(() => mutableStateOf(true));
  Row(
    {
      wrap: true,
      horizontalArrangement: Arrangement.spacedBy(14),
      verticalAlignment: "center",
    },
    () => {
      Button({ onClick: () => {} }, () => Text("As it comes"));
      Button({ shape: Shapes.full, onClick: () => {} }, () => Text("Round"));
      // The text and the side follow from the color.
      Button({ colors: { container: "#1f5fd0" }, onClick: () => {} }, () =>
        Text("Blue"),
      );
      Button(
        {
          loading: true,
          loadingLabel: "Saving",
          parts: { spinner: Modifier.size(28) },
        },
        () => Text("Large spinner"),
      );
      FilterChip({
        label: "Tea",
        selected: isTea.value,
        onClick: () => (isTea.value = !isTea.value),
        colors: { selected: "gold" },
      });
    },
  );
};
export default Changed;
