import { Icon, mutableStateOf, remember, type DataTableColumnMenu } from "../../framework.ts";
import { IconButton } from "../button/button.ts";
import { DropdownMenu } from "../overlay/dropdown-menu.ts";
import { DropdownMenuItem } from "../overlay/menu-items.ts";
import { Text } from "../text/text.ts";

const DOTS = "M12 5.5v.01M12 12v.01M12 18.5v.01";

/** What can be done with a column. CSS puts it at the end of the head, or at the start where the names are at the end. */
export const ColumnMenu = <T>({ label, actions, buttonModifier }: DataTableColumnMenu<T>): void => {
  const isOpen = remember(() => mutableStateOf(false));
  IconButton({
    contentDescription: label, size: 28, onClick: () => { isOpen.value = !isOpen.value; },
    modifier: buttonModifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
  }, () => Icon(DOTS, { size: 18, strokeWidth: 3 }));
  DropdownMenu({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label, align: "end" }, () => {
    for (const action of actions) {
      DropdownMenuItem({
        enabled: action.enabled,
        onClick: () => {
          isOpen.value = false;
          action.run();
        },
      }, () => Text(action.label));
    }
  });
};
