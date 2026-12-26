import {
  AnimatedVisibility, Column, Modifier, expandVertically, fadeIn, fadeOut,
  mutableStateOf, remember, shrinkVertically,
} from "compose-typescript";
import { Button, Colors, Shapes, Text } from "compose-typescript/ui";

const Details = () => {
  const isOpen = remember(() => mutableStateOf(false));
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      Button(
        { variant: "outlined", onClick: () => (isOpen.value = !isOpen.value) },
        () => Text(isOpen.value ? "Hide" : "Show"),
      );
      AnimatedVisibility(
        isOpen.value,
        () => {
          Text(
            "It pushes what is below. Press again halfway, and it turns around.",
            {
              as: "p",
              modifier: Modifier.margin({ top: 12 })
                .padding(16)
                .background(Colors.surfaceVariant)
                .borderRadius(Shapes.small),
            },
          );
        },
        {
          enter: fadeIn().plus(expandVertically()),
          exit: fadeOut().plus(shrinkVertically()),
        },
      );
      Text("Below", { modifier: Modifier.padding({ top: 12 }) });
    },
  );
};
export default Details;
