import { mutableStateOf, remember } from "compose-typescript";
import { Stack, Switch } from "compose-typescript/material";

const Settings = () => {
  const open = remember(() => mutableStateOf(true));
  const waiting = remember(() => mutableStateOf(false));
  Stack({ alignItems: "flex-start", spacing: 1 }, () => {
    Switch({
      label: "Take new registrations",
      checked: open.value,
      onCheckedChange: (on) => (open.value = on),
    });
    Switch({
      label: "Waiting list",
      checked: waiting.value,
      onCheckedChange: (on) => (waiting.value = on),
      enabled: open.value,
      helperText: open.value
        ? "Starts when all tables are taken."
        : "Needs new registrations.",
    });
  });
};
export default Settings;
