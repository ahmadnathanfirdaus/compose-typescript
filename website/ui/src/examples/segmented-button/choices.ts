import {
  Arrangement, Column, key, mutableStateListOf, mutableStateOf, remember,
} from "compose-typescript";
import {
  MultiChoiceSegmentedButtonRow, SegmentedButton, SingleChoiceSegmentedButtonRow,
  Text,
} from "compose-typescript/ui";

const Choices = () => {
  const view = remember(() => mutableStateOf("Week"));
  const styles = remember(() => mutableStateListOf("Bold"));
  const toggle = (name: string) => {
    if (styles.includes(name)) styles.splice(styles.indexOf(name), 1);
    else styles.push(name);
  };
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    SingleChoiceSegmentedButtonRow({ label: "View" }, () => {
      for (const name of ["Day", "Week", "Month"])
        key(name, () =>
          SegmentedButton(
            { selected: view.value === name, onClick: () => (view.value = name) },
            () => Text(name),
          ),
        );
    });
    MultiChoiceSegmentedButtonRow({ label: "Text style" }, () => {
      for (const name of ["Bold", "Italic", "Underlined"])
        key(name, () =>
          SegmentedButton(
            { selected: styles.includes(name), onClick: () => toggle(name) },
            () => Text(name),
          ),
        );
    });
  });
};
export default Choices;
