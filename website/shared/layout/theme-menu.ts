import { Box, Icon, Modifier, key, mutableStateOf, remember, rememberColorMode, setColorMode, type ColorMode } from "compose-typescript";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuRadioItem, IconButton, Text } from "compose-typescript/ui";
import { needsScript } from "../article/code-block.ts";

const MODES: { mode: ColorMode; label: string }[] = [{ mode: "system", label: "Same as device" }, { mode: "light", label: "Light" }, { mode: "dark", label: "Dark" }];
/** A circle of which one half is filled. */
const HALF = ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18", "M12 3v18", "M12 7.500h7", "M12 12h9", "M12 16.500h7"];

export const ThemeMenu = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const active = rememberColorMode();
  const close = () => { isOpen.value = false; };
  Box({ modifier: needsScript }, () => {
    IconButton({
      contentDescription: "Colors", onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
    }, () => Icon(HALF, { size: 20, strokeWidth: 1.5 }));
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: close, label: "Colors", align: "end" }, () => {
      DropdownMenuGroup({ label: "Colors", hideLabel: true }, () => {
        for (const { mode, label } of MODES) key(mode, () => {
          DropdownMenuRadioItem({ selected: mode === active, onClick: () => { setColorMode(mode); close(); } }, () => Text(label));
        });
      });
    });
  });
};
