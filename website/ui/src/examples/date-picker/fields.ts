import {
  Column, CompositionLocalProvider, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { formatDate, LocalDateLabels, type LocalDate } from "compose-typescript/date";
import { Text } from "compose-typescript/ui";
import { DatePickerField } from "compose-typescript/ui/date";
import { dateLabels } from "./labels.ts";

const Birthday = () => {
  const day = remember(() => mutableStateOf<LocalDate | null>("2026-12-26"));
  CompositionLocalProvider([LocalDateLabels.provides(dateLabels)], () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }) }, () => {
      DatePickerField({
        label: "Day",
        value: day.value,
        onValueChange: (value) => (day.value = value),
        min: "2026-01-01",
        modifier: Modifier.fillMaxWidth(),
      });
      Text(day.value ? formatDate(day.value, "en") : "Not a date yet", {
        modifier: Modifier.padding({ top: 12 }),
      });
    });
  });
};
export default Birthday;
