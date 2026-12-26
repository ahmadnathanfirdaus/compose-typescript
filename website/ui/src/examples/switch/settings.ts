import { Column, mutableStateOf, remember } from "compose-typescript";
import { Switch } from "compose-typescript/ui";

const Settings = () => {
  const hasNews = remember(() => mutableStateOf(true));
  const hasSound = remember(() => mutableStateOf(false));
  Column(() => {
    Switch({
      label: "Notifications",
      checked: hasNews.value,
      onCheckedChange: (on) => (hasNews.value = on),
    });
    Switch({
      label: "With a sound",
      checked: hasSound.value,
      enabled: hasNews.value,
      onCheckedChange: (on) => (hasSound.value = on),
    });
  });
};
export default Settings;
