import { mutableStateOf, remember } from "compose-typescript";
import type { LocalTime } from "compose-typescript/date";
import { Stack, Typography } from "compose-typescript/material";
import {
  MultiSectionDigitalClock, TimeClock,
} from "compose-typescript/material/date";

const Both = () => {
  const time = remember(() => mutableStateOf<LocalTime | null>("10:10"));
  const shared = {
    value: time.value, contentDescription: "Starts at",
    onValueChange: (next: LocalTime | null) => { time.value = next; },
  };
  Stack({ spacing: 2 }, () => {
    Typography(`Starts at ${time.value ?? "\u2026"}`);
    Stack({ direction: { xs: "column", sm: "row" }, spacing: 3 }, () => {
      TimeClock({ ...shared, hour12: true });
      MultiSectionDigitalClock({ ...shared, hour12: true });
    });
  });
};
export default Both;
