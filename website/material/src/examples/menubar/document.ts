import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Divider, MenuCheckboxItem, Menubar, MenubarItem, MenubarMenu, MenuItem, Stack,
  SubMenu, Typography,
} from "compose-typescript/material";

const Document = () => {
  const last = remember(() => mutableStateOf("Nothing yet"));
  const hasPrices = remember(() => mutableStateOf(true));
  const item = (label: string, hint?: string) =>
    MenuItem({ hint, onClick: () => { last.value = label; } }, () =>
      Typography(label),
    );
  Stack({ spacing: 2 }, () => {
    Menubar({ contentDescription: "Repair list" }, () => {
      MenubarMenu({ label: "List" }, () => {
        item("New");
        item("Save", "Ctrl+S");
        Divider();
        SubMenu({ label: "Send" }, () => {
          item("By mail");
          item("To the printer");
        });
      });
      MenubarMenu({ label: "View" }, () => {
        MenuCheckboxItem({
          checked: hasPrices.value,
          onCheckedChange: (on) => { hasPrices.value = on; },
        }, () => Typography("Prices"));
      });
      MenubarItem({ onClick: () => { last.value = "Help"; } }, () =>
        Typography("Help"),
      );
    });
    Typography(`Chosen: ${last.value}`, {
      modifier: Modifier.attr("role", "status"),
    });
  });
};
export default Document;
