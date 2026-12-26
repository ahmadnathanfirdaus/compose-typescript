import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Divider, Drawer, List, ListItemButton, ListItemText, Stack, Typography,
  type DrawerAnchor,
} from "compose-typescript/material";

const ANCHORS = ["start", "end", "top", "bottom"] as const;
const PAGES = [
  ["/components", "All components"], ["/guide/theme", "Theme"],
  ["/guide/density", "Density"],
];

const Temporary = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const anchor = remember(() => mutableStateOf<DrawerAnchor>("start"));
  const show = (side: DrawerAnchor) => () => {
    anchor.value = side;
    isOpen.value = true;
  };
  Stack({ direction: "row", spacing: 1, wrap: true }, () => {
    for (const side of ANCHORS) key(side, () =>
      Button({ variant: "outlined", onClick: show(side) }, () => Typography(side)),
    );
  });
  Drawer({
    open: isOpen.value, anchor: anchor.value, contentDescription: "Example menu",
    onDismissRequest: () => { isOpen.value = false; },
  }, () => {
    Typography("Compose Material", {
      variant: "h6", as: "p", modifier: Modifier.padding(16),
    });
    Divider();
    // Following a link closes it.
    List({ as: "div" }, () => {
      for (const [href, label] of PAGES) key(href, () =>
        ListItemButton({ href }, () => ListItemText(label)),
      );
    });
  });
};
export default Temporary;
