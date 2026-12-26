import { Layout, Modifier, key, type MeasurePolicy } from "compose-typescript";
import { Colors, Shapes, Text } from "compose-typescript/ui";

/** Every child starts where the one before it ended, a step to the right. */
const staircase: MeasurePolicy = (children, { maxWidth }) => {
  let y = 0;
  children.forEach((child, i) => {
    const placeable = child.measure({ maxWidth });
    placeable.place(i * 28, y);
    y += placeable.height + 6;
  });
  return { width: maxWidth, height: y };
};

const Steps = () => {
  Layout({ measurePolicy: staircase, modifier: Modifier.fillMaxWidth() }, () => {
    for (const step of ["Dig", "Pour", "Wait", "Build"]) {
      key(step, () =>
        Text(step, {
          modifier: Modifier.padding({ horizontal: 14, vertical: 6 })
            .background(Colors.primaryContainer)
            .borderRadius(Shapes.small),
        }),
      );
    }
  });
};
export default Steps;
