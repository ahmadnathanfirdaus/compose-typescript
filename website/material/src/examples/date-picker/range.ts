import { mutableStateOf, remember } from "compose-typescript";
import {
  isCompleteRange, lengthInDays, type DateRange,
} from "compose-typescript/date";
import { Stack, Typography } from "compose-typescript/material";
import { DateRangePicker } from "compose-typescript/material/date";

const Range = () => {
  const loan = remember(() => mutableStateOf<DateRange>({
    start: "2026-06-08", end: "2026-06-12",
  }));
  Stack({ spacing: 2 }, () => {
    DateRangePicker({
      label: "Borrow the drill", startLabel: "From", endLabel: "Until",
      value: loan.value, onValueChange: (range) => { loan.value = range; },
      min: "2026-06-01",
    });
    Typography(
      isCompleteRange(loan.value)
        ? `${lengthInDays(loan.value)} days`
        : "Choose both days",
    );
  });
};
export default Range;
