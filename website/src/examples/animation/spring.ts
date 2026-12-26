import {
  Box, Column, Modifier, animateColorAsState, animateDpAsState, animatedStyle,
  mutableStateOf, remember, spring,
} from "compose-typescript";
import { Button, Colors, Shapes, Text } from "compose-typescript/ui";

const Marble = () => {
  const isRight = remember(() => mutableStateOf(false));
  const x = animateDpAsState(isRight.value ? 180 : 0, {
    animationSpec: spring({ dampingRatio: 0.5, stiffness: 200 }),
  });
  const color = animateColorAsState(isRight.value ? Colors.primary : Colors.muted);
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    // Both values are read inside these functions, which only write to the element.
    // No composable runs per frame.
    Box({
      modifier: Modifier.size(48)
        .borderRadius(Shapes.full)
        .graphicsLayer(() => ({ translationX: x.value }))
        .then(animatedStyle(() => ({ "background-color": color.value }))),
    });
    Button(
      {
        variant: "outlined",
        modifier: Modifier.margin({ top: 16 }),
        onClick: () => (isRight.value = !isRight.value),
      },
      () => Text("Push it"),
    );
  });
};
export default Marble;
