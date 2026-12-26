import {
  Arrangement, BasicButton, BasicText, Column, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import {
  BasicCalendar, rememberDateRangeSelection, type DateRange,
} from "compose-typescript/date";
import { Colors } from "compose-typescript/ui";
import { dateLabels } from "./labels.ts";

const day = Modifier.css({ display: "grid", "place-items": "center" }).height(36);
const chosen = Modifier.background(Colors.primary).color(Colors.onPrimary);

const Stay = () => {
  const stay = remember(() => mutableStateOf<DateRange>({
    start: "2026-12-10", end: "2026-12-14",
  }));
  const selection = rememberDateRangeSelection({
    value: stay.value, onValueChange: (range) => (stay.value = range),
  });
  Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 320 }) }, () => {
    BasicCalendar({
      label: "Your stay", selection, labels: dateLabels, today: selection.today,
      header: ({ title, titleButton, previous, next }) => Row({
        modifier: Modifier.fillMaxWidth(),
        horizontalArrangement: Arrangement.SpaceBetween,
      }, () => {
        BasicButton(titleButton, () => BasicText(title));
        if (previous) BasicButton(previous, () => BasicText("‹"));
        if (next) BasicButton(next, () => BasicText("›"));
      }),
      dayModifier: (_date, { isSelected, isInRange, isToday, isEnabled }) => {
        if (isSelected) return day.then(chosen);
        if (isInRange) return day.background(Colors.primaryContainer);
        return day.alpha(isEnabled ? 1 : 0.4)
          .css({ "font-weight": isToday ? "700" : "400" });
      },
    });
  });
};
export default Stay;
