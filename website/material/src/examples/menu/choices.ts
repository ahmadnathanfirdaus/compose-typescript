import { Box, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Divider, Menu, MenuCheckboxItem, MenuGroup, MenuItem, MenuRadioItem,
  SubMenu, Typography,
} from "compose-typescript/material";

const ORDERS = ["Newest first", "By name", "By helper"];

const Choices = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const order = remember(() => mutableStateOf(ORDERS[0]));
  const showsDone = remember(() => mutableStateOf(true));
  const close = () => { isOpen.value = false; };
  Box({ modifier: Modifier.position("relative").width("fit-content") }, () => {
    Button({
      variant: "outlined", onClick: () => { isOpen.value = true; },
      modifier: Modifier.attrs({
        "aria-haspopup": "menu", "aria-expanded": String(isOpen.value),
      }),
    }, () => Typography("View"));
    Menu({
      open: isOpen.value, onDismissRequest: close, contentDescription: "View",
    }, () => {
      MenuGroup({ label: "Order" }, () => {
        for (const each of ORDERS) key(each, () => MenuRadioItem({
          selected: order.value === each, onClick: () => { order.value = each; },
        }, () => Typography(each)));
      });
      Divider();
      MenuCheckboxItem({
        checked: showsDone.value,
        onCheckedChange: (on) => { showsDone.value = on; },
      }, () => Typography("What works again"));
      Divider();
      SubMenu({ label: "Send the list" }, () => {
        MenuItem({ onClick: close }, () => Typography("By mail"));
        MenuItem({ onClick: close }, () => Typography("To the printer"));
      });
    });
  });
};
export default Choices;
