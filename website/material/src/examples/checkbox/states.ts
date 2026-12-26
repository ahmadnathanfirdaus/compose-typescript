import { mutableStateOf, remember } from "compose-typescript";
import { Checkbox, Stack } from "compose-typescript/material";

const States = () => {
  const agreed = remember(() => mutableStateOf(false));
  const news = remember(() => mutableStateOf(true));
  Stack({ spacing: 1, alignItems: "flex-start" }, () => {
    Checkbox({
      label: "I know that a repair can fail",
      checked: agreed.value,
      onCheckedChange: (on) => (agreed.value = on),
      required: true,
      error: agreed.value ? null : "Without this we cannot begin.",
    });
    Checkbox({
      label: "Write to me before the next repair day",
      checked: news.value,
      onCheckedChange: (on) => (news.value = on),
      helperText: "Four times a year.",
    });
    Checkbox({
      label: "Pick it up at home, no longer possible",
      checked: false,
      onCheckedChange: () => {},
      enabled: false,
    });
  });
};
export default States;
