import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Slider, Stack } from "compose-typescript/material";

const One = () => {
  const volume = remember(() => mutableStateOf(30));
  const light = remember(() => mutableStateOf(2));
  Stack(
    {
      spacing: 3,
      modifier: Modifier.widthIn({ max: 360 }).padding({ horizontal: 16 }),
    },
    () => {
      Slider({
        label: "Volume of the radio",
        value: volume.value,
        onValueChange: (next) => (volume.value = next),
        valueLabelDisplay: "auto",
        valueText: (n) => `${n}%`,
      });
      Slider({
        label: "Light on the table",
        value: light.value,
        onValueChange: (next) => (light.value = next),
        min: 0,
        max: 3,
        marks: [
          { value: 0, label: "Off" },
          { value: 1, label: "Low" },
          { value: 2, label: "Normal" },
          { value: 3, label: "Bright" },
        ],
      });
    },
  );
};
export default One;
