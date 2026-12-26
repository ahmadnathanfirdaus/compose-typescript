import { key, mutableStateOf, remember } from "compose-typescript";
import {
  Stack, ToggleButton, ToggleButtonGroup, Typography,
} from "compose-typescript/material";

const DAYS = ["Fri", "Sat", "Sun"];

const Several = () => {
  const days = remember(() => mutableStateOf(["Sat"]));
  const isMine = remember(() => mutableStateOf(false));
  Stack({ direction: "row", spacing: 2, wrap: true }, () => {
    ToggleButtonGroup(
      {
        contentDescription: "Days",
        color: "primary",
        value: days.value,
        onValueChange: (next) => (days.value = next),
      },
      () => {
        for (const day of DAYS) key(day, () => {
          ToggleButton({ value: day }, () => Typography(day));
        });
      },
    );
    ToggleButton(
      {
        checked: isMine.value,
        onCheckedChange: (on) => (isMine.value = on),
        color: "success",
      },
      () => Typography("Only mine"),
    );
  });
};
export default Several;
