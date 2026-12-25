import {
  CompositionLocalProvider, Text, mutableStateOf, remember,
} from "compose-typescript";
import {
  LocalDateLabels, TimePicker, formatTime, type LocalTime,
} from "compose-typescript/date";
import { dateLabels } from "./labels.ts";

const Alarm = () => {
  const time = remember(() => mutableStateOf<LocalTime | null>("06:45"));
  CompositionLocalProvider([LocalDateLabels.provides(dateLabels)], () => {
    TimePicker({
      label: "Alarm",
      dial: true,
      value: time.value,
      onValueChange: (value) => (time.value = value),
    });
    Text(
      time.value ? `Rings at ${formatTime(time.value, "en")}` : "Not complete yet",
    );
  });
};
export default Alarm;
