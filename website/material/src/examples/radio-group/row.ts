import { key, mutableStateOf, remember } from "compose-typescript";
import { Radio, RadioGroup } from "compose-typescript/material";

const HOURS = ["10:00", "12:00", "14:00"];

const InRow = () => {
  const hour = remember(() => mutableStateOf(""));
  RadioGroup(
    {
      label: "When do you come?",
      row: true,
      required: true,
      value: hour.value,
      onValueChange: (next) => (hour.value = next),
      error: hour.value ? null : "Choose an hour, so nobody has to wait.",
    },
    () => {
      for (const each of HOURS) key(each, () => Radio({ value: each, label: each }));
    },
  );
};
export default InRow;
