import { mutableStateOf, remember } from "compose-typescript";
import { NumberField, Stack } from "compose-typescript/material";

const Both = () => {
  const things = remember(() => mutableStateOf(1));
  const weight = remember(() => mutableStateOf(2.5));
  Stack({ spacing: 3, alignItems: "flex-start" }, () => {
    NumberField({
      label: "Things you bring",
      buttons: "sides",
      min: 1,
      max: 5,
      value: things.value,
      onValueChange: (next) => (things.value = next),
      valueText: (n) => `${n} ${n === 1 ? "thing" : "things"}`,
      helperText: "Five at most.",
    });
    NumberField({
      label: "Weight",
      min: 0,
      max: 25,
      step: 0.5,
      endAdornment: "kg",
      value: weight.value,
      onValueChange: (next) => (weight.value = next),
    });
  });
};
export default Both;
