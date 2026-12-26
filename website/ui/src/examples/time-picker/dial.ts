import {
  CompositionLocalProvider, mutableStateOf, remember,
} from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { formatTime, LocalDateLabels, type LocalTime } from "compose-typescript/date";
import { TimePicker } from "compose-typescript/ui/date";
import { dateLabels } from "../date-picker/labels.ts";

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
