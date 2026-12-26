import { Column, mutableStateOf, remember } from "compose-typescript";
import { Checkbox } from "compose-typescript/ui";

const Terms = () => {
  const isAgreed = remember(() => mutableStateOf(false));
  Column(() => {
    Checkbox({
      label: "I have read the rules",
      checked: isAgreed.value,
      onCheckedChange: (on) => (isAgreed.value = on),
      error: isAgreed.value ? null : "Please read them first.",
    });
    Checkbox({
      label: "Switched off",
      checked: true,
      enabled: false,
      onCheckedChange: () => {},
    });
  });
};
export default Terms;
