import { key, Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Collapse, List, ListItemButton, ListItemText, Paper, SvgIcon,
} from "compose-typescript/material";

const ARROW = "m12 15.500-6-6L7.500 8l4.500 4.500L16.500 8 18 9.500z";
const THINGS = ["Lamps", "Radios", "Clocks"];

const Navigation = () => {
  const isOpen = remember(() => mutableStateOf(true));
  const chosen = remember(() => mutableStateOf("Radios"));
  const Row = (name: string, modifier?: typeof Modifier) => {
    ListItemButton(
      {
        selected: chosen.value === name,
        onClick: () => (chosen.value = name),
        modifier,
      },
      () => ListItemText(name),
    );
  };
  Paper({ variant: "outlined", modifier: Modifier.widthIn({ max: 320 }) }, () => {
    List({ as: "nav", contentDescription: "Repair day" }, () => {
      Row("Dates");
      ListItemButton(
        {
          expanded: isOpen.value,
          expandIcon: () => SvgIcon(ARROW),
          onClick: () => (isOpen.value = !isOpen.value),
        },
        () => ListItemText("What we repair"),
      );
      Collapse(isOpen.value, () => {
        List({ as: "div", disablePadding: true }, () => {
          for (const thing of THINGS) key(thing, () => {
            Row(thing, Modifier.css({ "padding-inline-start": "32px" }));
          });
        });
      });
    });
  });
};
export default Navigation;
