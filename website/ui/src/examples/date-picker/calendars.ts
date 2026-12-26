import {
  Arrangement, Column, CompositionLocalProvider, Modifier, mutableStateOf,
  remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import {
  LocalDateLabels, dayOfWeek, formatDate, type LocalDate,
} from "compose-typescript/date";
import {
  DatePicker, DatePickerDialog, MultipleDatePicker,
} from "compose-typescript/ui/date";
import { dateLabels } from "./labels.ts";

const Calendars = () => {
  const day = remember(() => mutableStateOf<LocalDate | null>("2026-12-24"));
  const daysOff = remember(() =>
    mutableStateOf<LocalDate[]>(["2026-12-24", "2026-12-28"]),
  );
  const isOpen = remember(() => mutableStateOf(false));
  CompositionLocalProvider([LocalDateLabels.provides(dateLabels)], () => {
    Column(
      {
        modifier: Modifier.fillMaxWidth(),
        verticalArrangement: Arrangement.spacedBy(24),
      },
      () => {
        DatePicker({
          label: "A working day",
          value: day.value,
          onValueChange: (value) => (day.value = value),
          isSelectable: (date) => dayOfWeek(date) < 6,
          showWeekNumbers: true,
        });
        MultipleDatePicker({
          label: "Days off, three at most",
          values: daysOff.value,
          onValuesChange: (values) => (daysOff.value = values),
          maxCount: 3,
        });
        Button({ variant: "outlined", onClick: () => (isOpen.value = true) }, () =>
          Text(day.value ? formatDate(day.value, "en") : "Choose a day"),
        );
        DatePickerDialog({
          label: "A working day",
          open: isOpen.value,
          onDismissRequest: () => (isOpen.value = false),
          value: day.value,
          onConfirm: (value) => {
            day.value = value;
            isOpen.value = false;
          },
        });
      },
    );
  });
};
export default Calendars;
