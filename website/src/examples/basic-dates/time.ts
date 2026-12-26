import {
  Alignment, Arrangement, BasicButton, BasicText, Modifier, Row, mutableStateOf,
  remember,
} from "compose-typescript";
import {
  BasicTimeDial, BasicTimeInput, BasicTimePicker, type LocalTime,
} from "compose-typescript/date";
import { Colors } from "compose-typescript/ui";
import { dateLabels } from "./labels.ts";

const input = Modifier.width(56).padding(8).border(1, Colors.controlOutline)
  .css({ "text-align": "center" });

const Opening = () => {
  const time = remember(() => mutableStateOf<LocalTime | null>("19:30"));
  BasicTimePicker({
    label: "Opens at", value: time.value, onValueChange: (next) => (time.value = next),
    labels: dateLabels, dial: true, verticalArrangement: Arrangement.spacedBy(16),
  }, ({ isHour12, isPm, setPm, dayPeriods, showsDial }) => {
    Row({
      verticalAlignment: Alignment.CenterVertically,
      horizontalArrangement: Arrangement.spacedBy(8),
      modifier: Modifier.css({ direction: "ltr" }),
    }, () => {
      BasicTimeInput({ part: "hour", modifier: input });
      BasicText(":");
      BasicTimeInput({ part: "minute", modifier: input });
      if (isHour12) {
        BasicButton({ onClick: () => setPm(!isPm) }, () => {
          BasicText(dayPeriods[isPm ? 1 : 0]);
        });
      }
    });
    if (showsDial) {
      BasicTimeDial({
        modifier: Modifier.borderRadius("50%").border(1, Colors.outline),
        numberModifier: ({ isSelected }) =>
          Modifier.css({ "font-weight": isSelected ? "700" : "400" }),
      });
    }
  });
};
export default Opening;
