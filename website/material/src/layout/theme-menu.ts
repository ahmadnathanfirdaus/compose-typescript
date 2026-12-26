import { Box, Modifier, key, mutableStateOf, remember, rememberColorMode, setColorMode, type ColorMode } from "compose-typescript";
import { IconButton, Menu, MenuGroup, MenuRadioItem, SvgIcon, Typography } from "compose-typescript/material";
import { needsScript } from "../../../shared/article/code-block.ts";

const MODES: { mode: ColorMode; label: string }[] = [{ mode: "system", label: "Same as device" }, { mode: "light", label: "Light" }, { mode: "dark", label: "Dark" }];
/** A circle of which one half is filled. */
const HALF = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2v14a7 7 0 0 1 0-14z";

export const ThemeMenu = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const active = rememberColorMode();
  const close = () => { isOpen.value = false; };
  Box({ modifier: needsScript }, () => {
    IconButton({
      contentDescription: "Colors", color: "inherit", onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
    }, () => SvgIcon(HALF));
    Menu({ open: isOpen.value, onDismissRequest: close, contentDescription: "Colors", placement: "bottom-end" }, () => {
      MenuGroup({ label: "Colors", hideLabel: true }, () => {
        for (const { mode, label } of MODES) key(mode, () => {
          MenuRadioItem({ selected: mode === active, onClick: () => { setColorMode(mode); close(); } }, () => Typography(label));
        });
      });
    });
  });
};
