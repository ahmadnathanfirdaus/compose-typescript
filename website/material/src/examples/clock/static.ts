import { Modifier, mutableStateOf, remember } from "compose-typescript";
import type { LocalTime } from "compose-typescript/date";
import { Paper } from "compose-typescript/material";
import { StaticTimePicker } from "compose-typescript/material/date";

const Static = () => {
  const time = remember(() => mutableStateOf<LocalTime | null>("14:30"));
  Paper({ variant: "outlined", modifier: Modifier.widthIn({ max: 322 }) }, () => {
    StaticTimePicker({
      label: "Pick it up at", value: time.value, hour12: false,
      onValueChange: (next) => { time.value = next; },
    });
  });
};
export default Static;
