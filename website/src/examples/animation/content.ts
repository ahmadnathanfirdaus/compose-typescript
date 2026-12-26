import {
  AnimatedContent, Arrangement, Column, Crossfade, Row, mutableStateOf, remember,
  slideInVertically, slideOutVertically,
} from "compose-typescript";
import { Button, Text, Typography } from "compose-typescript/ui";

const Scoreboard = () => {
  const goals = remember(() => mutableStateOf(0));
  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Row(
      {
        horizontalArrangement: Arrangement.spacedBy(12),
        verticalAlignment: "center",
      },
      () => {
        Button({ onClick: () => goals.value++ }, () => Text("Goal"));
        // The new number comes from below and pushes the old one out.
        AnimatedContent(
          goals.value,
          (count) => Text(count, { style: Typography.headline }),
          {
            transitionSpec: () =>
              slideInVertically((height) => height).togetherWith(
                slideOutVertically((height) => -height),
              ),
          },
        );
      },
    );
    Crossfade(goals.value % 2 === 0, (isEven) =>
      Text(isEven ? "An even number of goals" : "An odd number of goals"),
    );
  });
};
export default Scoreboard;
