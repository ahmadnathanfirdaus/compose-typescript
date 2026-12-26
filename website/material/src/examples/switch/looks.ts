import { mutableStateOf, remember } from "compose-typescript";
import { Stack, Switch } from "compose-typescript/material";

const Looks = () => {
  const isOn = remember(() => mutableStateOf(true));
  const shared = {
    checked: isOn.value,
    onCheckedChange: (on: boolean) => (isOn.value = on),
  };
  Stack({ direction: "row", wrap: true, alignItems: "center" }, () => {
    Switch({ label: "Small", size: "small", ...shared });
    Switch({ label: "Success", color: "success", ...shared });
    Switch({ label: "Name first", labelPlacement: "start", ...shared });
  });
};
export default Looks;
