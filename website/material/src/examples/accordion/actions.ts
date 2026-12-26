import { mutableStateOf, remember } from "compose-typescript";
import {
  Accordion, AccordionActions, AccordionDetails, AccordionSummary, Button,
  SvgIcon, Typography,
} from "compose-typescript/material";

const ARROW = "m12 15.500-6-6L7.500 8l4.500 4.500L16.500 8 18 9.500z";

const Actions = () => {
  const isOpen = remember(() => mutableStateOf(true));
  const close = () => (isOpen.value = false);
  Accordion(
    {
      expanded: isOpen.value,
      onExpandedChange: (expanded) => (isOpen.value = expanded),
      variant: "outlined",
      disableGutters: true,
      summary: () =>
        AccordionSummary({ expandIcon: () => SvgIcon(ARROW) }, () =>
          Typography("Your place on Saturday"),
        ),
    },
    () => {
      AccordionDetails(() => Typography("At 11, at the table next to the door."));
      AccordionActions(() => {
        Button({ size: "small", onClick: close }, () => Typography("Give it up"));
        Button({ size: "small", onClick: close }, () => Typography("Keep it"));
      });
    },
  );
  Accordion(
    {
      summary: "Your place in June",
      variant: "outlined",
      disableGutters: true,
      enabled: false,
    },
    () => {},
  );
};
export default Actions;
