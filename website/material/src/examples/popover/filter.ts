import { Box, Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Checkbox, FormGroup, Popover, Stack, Typography,
} from "compose-typescript/material";

const Filter = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const lamps = remember(() => mutableStateOf(true));
  const radios = remember(() => mutableStateOf(false));
  const count = Number(lamps.value) + Number(radios.value);
  Box({ modifier: Modifier.position("relative").width("fit-content") }, () => {
    Button({
      variant: "outlined", onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attrs({
        "aria-haspopup": "dialog", "aria-expanded": String(isOpen.value),
      }),
    }, () => Typography(count ? `Filter (${count})` : "Filter"));
    Popover({
      open: isOpen.value, onDismissRequest: () => { isOpen.value = false; },
      contentDescription: "Filter", gap: 4, contentPadding: 16,
    }, () => Stack({ spacing: 1 }, () => {
      FormGroup({ label: "Show only" }, () => {
        Checkbox({
          label: "Lamps", checked: lamps.value,
          onCheckedChange: (on) => { lamps.value = on; },
        });
        Checkbox({
          label: "Radios", checked: radios.value,
          onCheckedChange: (on) => { radios.value = on; },
        });
      });
      Button({ onClick: () => { isOpen.value = false; } }, () =>
        Typography("Done"),
      );
    }));
  });
};
export default Filter;
