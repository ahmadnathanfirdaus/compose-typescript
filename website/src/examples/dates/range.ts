import {
  Arrangement, Column, CompositionLocalProvider, Modifier, Text, mutableStateOf,
  remember,
} from "compose-typescript";
import {
  DateRangePicker, EMPTY_RANGE, LocalDateLabels, formatDateRange, isCompleteRange,
  lengthInDays, monthAround, weekAround, type DateRange,
} from "compose-typescript/date";
import { dateLabels } from "./labels.ts";

const Stay = () => {
  const stay = remember(() => mutableStateOf<DateRange>(EMPTY_RANGE));
  CompositionLocalProvider([LocalDateLabels.provides(dateLabels)], () => {
    Column(
      {
        modifier: Modifier.fillMaxWidth(),
        verticalArrangement: Arrangement.spacedBy(12),
      },
      () => {
        DateRangePicker({
          label: "Your stay",
          value: stay.value,
          onValueChange: (range) => (stay.value = range),
          presets: [
            { label: "This week", rangeOf: (today) => weekAround(today, 1) },
            { label: "This month", rangeOf: monthAround },
          ],
        });
        Text(
          isCompleteRange(stay.value)
            ? `${formatDateRange(stay.value, "en")}, ${lengthInDays(stay.value)} days`
            : "Choose the first and the last day",
        );
      },
    );
  });
};
export default Stay;
