import { mutableStateOf, remember } from "compose-typescript";
import type { DateRange, LocalDate, LocalDateTime, LocalTime } from "compose-typescript/date";
import { DataGrid, RichTreeView, Typography } from "compose-typescript/material";
import {
  DateCalendar, DatePicker, DateRangeCalendar, DateRangePicker, DateTimePicker, MultiSectionDigitalClock, StaticDatePicker, StaticTimePicker, TimeClock, TimePicker,
} from "compose-typescript/material/date";

/** What only pages download that have it: a tree, a data grid, and everything about dates. */
const Data = () => {
  const day = remember(() => mutableStateOf<LocalDate | null>("2026-12-26"));
  const time = remember(() => mutableStateOf<LocalTime | null>("19:30"));
  const both = remember(() => mutableStateOf<LocalDateTime | null>("2026-12-26T19:30"));
  const range = remember(() => mutableStateOf<DateRange>({ start: "2026-12-24", end: "2026-12-26" }));
  const today = "2026-12-26";
  const date = { today, value: day.value, onValueChange: (next: LocalDate | null) => { day.value = next; } } as const;
  const clock = { value: time.value, onValueChange: (next: LocalTime | null) => { time.value = next; } };
  const stay = { today, value: range.value, onValueChange: (next: DateRange) => { range.value = next; } } as const;
  Typography("Data", { variant: "h4", as: "h1" });
  RichTreeView({ contentDescription: "Files", nodes: [{ id: "a", label: "A", children: [{ id: "b", label: "B" }] }], checked: ["b"], onCheckedChange: () => {} });
  DataGrid({
    caption: "Numbers", rows: [2, 1], rowKey: (n) => n, columns: [{ id: "n", header: "Number", value: (n) => n, filter: { type: "range" } }], selectable: true, showToolbar: true, pagination: {}, rowDetails: (n) => Typography(`About ${n}`),
  });
  DateCalendar({ contentDescription: "Day", ...date });
  DateRangeCalendar({ contentDescription: "Stay", ...stay });
  TimeClock({ contentDescription: "Time", ...clock });
  MultiSectionDigitalClock({ contentDescription: "Time", ...clock });
  StaticDatePicker({ label: "Day", ...date });
  StaticTimePicker({ label: "Time", ...clock });
  DatePicker({ label: "Day", ...date });
  TimePicker({ label: "Time", ...clock });
  DateTimePicker({ label: "Day and time", today, value: both.value, onValueChange: (next) => { both.value = next; } });
  DateRangePicker({ label: "Stay", ...stay });
};
export default Data;
