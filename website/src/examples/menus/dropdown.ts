import {
  Box, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuRadioItem, DropdownSubMenu, Text,
} from "compose-typescript/ui";

const ViewMenu = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const hasRuler = remember(() => mutableStateOf(true));
  const zoom = remember(() => mutableStateOf("100%"));
  const close = () => (isOpen.value = false);
  Box(() => {
    Button(
      {
        variant: "outlined",
        onClick: () => (isOpen.value = !isOpen.value),
        modifier: Modifier.attrs({
          "aria-haspopup": "menu",
          "aria-expanded": String(isOpen.value),
        }),
      },
      () => Text("View"),
    );
    DropdownMenu(
      { label: "View", expanded: isOpen.value, onDismissRequest: close },
      () => {
        DropdownMenuCheckboxItem(
          {
            checked: hasRuler.value,
            onCheckedChange: (on) => (hasRuler.value = on),
          },
          () => Text("Ruler"),
        );
        DropdownMenuGroup({ label: "Zoom" }, () => {
          for (const size of ["50%", "100%", "200%"]) {
            key(size, () =>
              DropdownMenuRadioItem(
                {
                  selected: zoom.value === size,
                  onClick: () => {
                    zoom.value = size;
                    close();
                  },
                },
                () => Text(size),
              ),
            );
          }
        });
        DropdownSubMenu({ label: "Export" }, () => {
          DropdownMenuItem({ onClick: close }, () => Text("As a picture"));
          DropdownMenuItem({ onClick: close, shortcut: "Ctrl+P" }, () =>
            Text("As a PDF"),
          );
        });
      },
    );
  });
};
export default ViewMenu;
