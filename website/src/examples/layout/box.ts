import { Alignment, Box, Colors, Modifier, Shapes, Text } from "compose-typescript";

const Poster = () => {
  Box(
    {
      contentAlignment: Alignment.Center,
      modifier: Modifier.fillMaxWidth()
        .height(180)
        .background(Colors.surfaceVariant)
        .borderRadius(Shapes.medium)
        .padding(12),
    },
    () => {
      Text("In the middle");
      Text("Top right", { modifier: Modifier.align(Alignment.TopEnd) });
      Text("Bottom left", { modifier: Modifier.align(Alignment.BottomStart) });
    },
  );
};
export default Poster;
