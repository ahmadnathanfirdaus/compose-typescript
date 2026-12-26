import { Modifier, mutableStateOf, remember } from "compose-typescript";
import type { LocalDate } from "compose-typescript/date";
import { Paper } from "compose-typescript/material";
import { StaticDatePicker } from "compose-typescript/material/date";

const Static = () => {
  const day = remember(() => mutableStateOf<LocalDate>("2026-06-06"));
  Paper({ variant: "outlined", modifier: Modifier.widthIn({ max: 322 }) }, () => {
    StaticDatePicker({
      label: "Pick it up on", value: day.value,
      onValueChange: (date) => { day.value = date; },
    });
  });
};
export default Static;
