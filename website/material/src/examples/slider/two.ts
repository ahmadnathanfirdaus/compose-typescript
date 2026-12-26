import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Slider } from "compose-typescript/material";

const Two = () => {
  const hours = remember(() => mutableStateOf({ start: 10, end: 14 }));
  Slider({
    label: "When can you help?",
    value: hours.value,
    onValueChange: (next) => (hours.value = next),
    startLabel: "From",
    endLabel: "Until",
    min: 9,
    max: 18,
    minDistance: 1,
    marks: true,
    valueLabelDisplay: "on",
    valueText: (n) => `${n}:00`,
    modifier: Modifier.widthIn({ max: 360 }),
  });
};
export default Two;
