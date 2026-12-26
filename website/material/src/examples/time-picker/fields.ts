import { mutableStateOf, remember } from "compose-typescript";
import type { LocalDateTime, LocalTime } from "compose-typescript/date";
import { Stack, Typography } from "compose-typescript/material";
import { DateTimePicker, TimePicker } from "compose-typescript/material/date";

const Fields = () => {
  const start = remember(() => mutableStateOf<LocalTime | null>("10:30"));
  const visit = remember(() =>
    mutableStateOf<LocalDateTime | null>("2026-06-06T14:15"),
  );
  Stack({ spacing: 3, alignItems: "flex-start" }, () => {
    TimePicker({
      label: "Starts at", value: start.value,
      onValueChange: (time) => { start.value = time; },
      min: "10:00", max: "16:00", minuteStep: 15,
      helperText: "Between 10 and 16, every quarter",
    });
    DateTimePicker({
      label: "My visit", value: visit.value,
      onValueChange: (next) => { visit.value = next; },
      hour12: false, min: "2026-06-01T10:00",
    });
    Typography(`Values: ${start.value ?? "null"} and ${visit.value ?? "null"}`);
  });
};
export default Fields;
