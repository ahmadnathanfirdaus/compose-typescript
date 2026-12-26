import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Collapse, Typography } from "compose-typescript/material";

const Details = () => {
  const isOpen = remember(() => mutableStateOf(false));
  Button(
    {
      onClick: () => (isOpen.value = !isOpen.value),
      modifier: Modifier.attr("aria-expanded", String(isOpen.value)),
    },
    () => Typography("What can we not repair?"),
  );
  Collapse(isOpen.value, () => {
    Typography("Microwave ovens and screens. They are dangerous to open.", {
      modifier: Modifier.padding({ horizontal: 8, bottom: 16 }),
    });
  });
  Typography("The hall is open from 10:00 to 16:00.");
};
export default Details;
