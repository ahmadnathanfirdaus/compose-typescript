import {
  Canvas, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Colors, Slider } from "compose-typescript/ui";

const Tank = () => {
  const level = remember(() => mutableStateOf(60));
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    // The drawing reads the state itself, so a new level draws again without a
    // recomposition.
    Canvas(
      {
        contentDescription: "A water tank",
        modifier: Modifier.fillMaxWidth().height(140),
      },
      (scope) => {
        const { width, height } = scope.size;
        const top = height * (1 - level.value / 100);
        scope.drawRect(Colors.primary, { y: top, width, height: height - top });
        scope.drawRect(Colors.outline, { width, height, strokeWidth: 2 });
      },
    );
    Slider({
      label: "Level",
      value: level.value,
      valueText: `${level.value}%`,
      onValueChange: (v) => (level.value = v),
    });
  });
};
export default Tank;
