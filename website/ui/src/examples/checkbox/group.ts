import {
  Column, Modifier, key, mutableStateOf, remember, toggleableStateOf,
} from "compose-typescript";
import { Checkbox, TriStateCheckbox } from "compose-typescript/ui";

const TOPICS = ["Comments", "Messages", "Events"];

const Topics = () => {
  const chosen = remember(() => mutableStateOf([true, false, false]));
  const all = toggleableStateOf(chosen.value);
  Column(() => {
    TriStateCheckbox({
      label: "All topics",
      state: all,
      onClick: () => (chosen.value = chosen.value.map(() => all !== "on")),
    });
    TOPICS.forEach((label, i) =>
      key(label, () =>
        Checkbox({
          label,
          checked: chosen.value[i],
          modifier: Modifier.margin({ left: 28 }),
          onCheckedChange: (on) => (chosen.value = chosen.value.with(i, on)),
        }),
      ),
    );
  });
};
export default Topics;
