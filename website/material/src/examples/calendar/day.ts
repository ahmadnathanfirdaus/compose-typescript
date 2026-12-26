import { Element, Modifier, mutableStateOf, remember } from "compose-typescript";
import { dayOfWeek, type LocalDate } from "compose-typescript/date";
import { Paper } from "compose-typescript/material";
import { DateCalendar } from "compose-typescript/material/date";

const PARTY = "2026-06-20";
const dot = Modifier.size(5).css({
  "border-radius": "50%", "background-color": "currentColor",
});

const Day = () => {
  const day = remember(() => mutableStateOf<LocalDate>("2026-06-13"));
  Paper({ variant: "outlined", modifier: Modifier.widthIn({ max: 322 }) }, () => {
    DateCalendar({
      contentDescription: "Repair day", value: day.value, firstDay: 1,
      onValueChange: (date) => { day.value = date; },
      // Fridays and Saturdays.
      isSelectable: (date) => [5, 6].includes(dayOfWeek(date)),
      dayContent: (date) => {
        if (date === PARTY) Element("span", { modifier: dot });
      },
      dayDescription: (date) => (date === PARTY ? "Summer party" : undefined),
    });
  });
};
export default Day;
