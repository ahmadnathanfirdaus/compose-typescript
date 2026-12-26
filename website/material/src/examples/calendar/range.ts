import { mutableStateOf, remember } from "compose-typescript";
import type { DateRange } from "compose-typescript/date";
import { DateRangeCalendar } from "compose-typescript/material/date";

const PRESETS = [
  { label: "First week", start: "2026-06-01", end: "2026-06-07" },
  { label: "All of June", start: "2026-06-01", end: "2026-06-30" },
] as const;

const Range = () => {
  const range = remember(() => mutableStateOf<DateRange>({
    start: "2026-06-08", end: "2026-06-19",
  }));
  DateRangeCalendar({
    contentDescription: "The hall is closed", value: range.value, firstDay: 1,
    onValueChange: (next) => { range.value = next; },
    presets: PRESETS.map(({ label, start, end }) => ({
      label, rangeOf: () => ({ start, end }),
    })),
  });
};
export default Range;
