import {
  Arrangement, Column, Icon, Row, key, mutableStateListOf, mutableStateOf,
  remember,
} from "compose-typescript";
import {
  IconToggleButton, MultiChoiceSegmentedButtonRow, SegmentedButton,
  SingleChoiceSegmentedButtonRow, Text, ToggleButton,
} from "compose-typescript/ui";

const STAR =
  "M12 4l2.500 5.200 5.700.700-4.200 3.900 1.100 5.600L12 16.600l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z";
const VIEWS = ["Day", "Week", "Month"];

const Toggles = () => {
  const isFollowing = remember(() => mutableStateOf(true));
  const isStarred = remember(() => mutableStateOf(false));
  const view = remember(() => mutableStateOf("Week"));
  const styles = remember(() => mutableStateListOf("Bold"));

  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Row({ horizontalArrangement: Arrangement.spacedBy(10) }, () => {
      ToggleButton(
        {
          checked: isFollowing.value,
          onCheckedChange: (on) => (isFollowing.value = on),
        },
        () => Text("Follow"),
      );
      IconToggleButton(
        {
          contentDescription: "Star",
          checked: isStarred.value,
          onCheckedChange: (on) => (isStarred.value = on),
        },
        () => Icon(STAR),
      );
    });
    SingleChoiceSegmentedButtonRow({ label: "View" }, () => {
      for (const name of VIEWS)
        key(name, () =>
          SegmentedButton(
            { selected: view.value === name, onClick: () => (view.value = name) },
            () => Text(name),
          ),
        );
    });
    MultiChoiceSegmentedButtonRow({ label: "Text style" }, () => {
      for (const name of ["Bold", "Italic"])
        key(name, () =>
          SegmentedButton(
            {
              selected: styles.includes(name),
              onClick: () => {
                if (styles.includes(name)) styles.splice(styles.indexOf(name), 1);
                else styles.push(name);
              },
            },
            () => Text(name),
          ),
        );
    });
  });
};
export default Toggles;
