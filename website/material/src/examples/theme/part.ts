import { mutableStateOf, remember } from "compose-typescript";
import {
  Button, MaterialTheme, Paper, Stack, Switch, Typography,
} from "compose-typescript/material";

const Part = () => {
  const isOn = remember(() => mutableStateOf(true));
  MaterialTheme(
    {
      mode: "dark",
      colors: { primary: "#ffca28" },
      components: { button: { shape: 20 } },
    },
    () => {
      Paper({ elevation: 3, contentPadding: 24 }, () => {
        Stack({ spacing: 2, alignItems: "flex-start" }, () => {
          Typography("This part is dark on every page", {
            variant: "h6",
            as: "h3",
          });
          Switch({
            label: "Remind me",
            checked: isOn.value,
            onCheckedChange: (on) => (isOn.value = on),
          });
          Stack({ direction: "row", spacing: 1 }, () => {
            Button({ variant: "contained", onClick: () => {} }, () =>
              Typography("Come along"),
            );
            Button({ onClick: () => {} }, () => Typography("Later"));
          });
        });
      });
    },
  );
};
export default Part;
