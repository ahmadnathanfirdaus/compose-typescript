import { mutableStateOf, remember } from "compose-typescript";
import { dayOfWeek, type LocalDate } from "compose-typescript/date";
import { Stack, Typography } from "compose-typescript/material";
import { DatePicker } from "compose-typescript/material/date";

const Fields = () => {
  const day = remember(() => mutableStateOf<LocalDate | null>("2026-06-06"));
  Stack({ spacing: 3, alignItems: "flex-start" }, () => {
    DatePicker({
      label: "Repair day", value: day.value,
      onValueChange: (date) => { day.value = date; },
      min: "2026-06-01", max: "2026-12-31",
      isSelectable: (date) => dayOfWeek(date) === 6,
      helperText: "Always on a Saturday",
    });
    Typography(`Value: ${day.value ?? "null"}`);
    DatePicker({
      label: "Birthday", name: "birthday", variant: "filled", size: "small",
      max: "2026-12-26", initialView: "years", initialMonth: "1990-01-01",
    });
  });
};
export default Fields;
