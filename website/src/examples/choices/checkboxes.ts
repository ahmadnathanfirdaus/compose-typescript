import {
  Column, Modifier, key, mutableStateOf, remember, toggleableStateOf,
} from "compose-typescript";
import { Checkbox, Switch, TriStateCheckbox } from "compose-typescript/ui";

const TOPICS = ["Comments", "Messages", "Events"];

const Notifications = () => {
  const isOn = remember(() => mutableStateOf(true));
  const chosen = remember(() => mutableStateOf([true, false, false]));
  const all = toggleableStateOf(chosen.value);
  Column(() => {
    Switch({
      label: "Notifications",
      checked: isOn.value,
      onCheckedChange: (on) => (isOn.value = on),
    });
    TriStateCheckbox({
      label: "All topics",
      state: all,
      enabled: isOn.value,
      onClick: () => (chosen.value = chosen.value.map(() => all !== "on")),
    });
    TOPICS.forEach((label, i) =>
      key(label, () =>
        Checkbox({
          label,
          checked: chosen.value[i],
          enabled: isOn.value,
          modifier: Modifier.margin({ left: 28 }),
          onCheckedChange: (on) => (chosen.value = chosen.value.with(i, on)),
        }),
      ),
    );
  });
};
export default Notifications;
