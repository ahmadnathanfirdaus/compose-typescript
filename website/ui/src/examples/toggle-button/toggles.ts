import {
  Arrangement, Icon, Row, mutableStateOf, remember,
} from "compose-typescript";
import { IconToggleButton, Text, ToggleButton } from "compose-typescript/ui";

const STAR = "M12 4l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6-5.1-2.8-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z";

const Toggles = () => {
  const isFollowing = remember(() => mutableStateOf(true));
  const isStarred = remember(() => mutableStateOf(false));
  Row({ horizontalArrangement: Arrangement.spacedBy(12) }, () => {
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
    ToggleButton({ checked: true, enabled: false, onCheckedChange: () => {} }, () =>
      Text("Switched off"),
    );
  });
};
export default Toggles;
