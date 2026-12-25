import {
  BoxWithConstraints, Column, Modifier, Slider, Text, mutableStateOf, remember,
} from "compose-typescript";

const Panel = () => {
  const width = remember(() => mutableStateOf(100));
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    Slider({
      label: "Width of the box",
      value: width.value,
      min: 30,
      max: 100,
      valueText: `${width.value}%`,
      onValueChange: (v) => (width.value = v),
    });
    BoxWithConstraints(
      { modifier: Modifier.width(`${width.value}%`).padding({ top: 12 }) },
      ({ maxWidth }) => {
        Text(
          maxWidth > 360
            ? `${Math.round(maxWidth)} px: room for a table`
            : `${Math.round(maxWidth)} px: show a list instead`,
        );
      },
    );
  });
};
export default Panel;
