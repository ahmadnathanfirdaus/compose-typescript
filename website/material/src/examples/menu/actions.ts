import { Box, Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, SvgIcon,
  Typography,
} from "compose-typescript/material";

const MORE =
  "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4z";
const PEN = "M3 17.3V21h3.7L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z";
const COPY = "M16 1H4a2 2 0 0 0-2 2v14h2V3h12zM19 5H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z";

const Actions = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const last = remember(() => mutableStateOf("Nothing yet"));
  const choose = (what: string) => () => {
    last.value = what;
    isOpen.value = false;
  };
  Stack({ direction: "row", spacing: 2, alignItems: "center" }, () => {
    Box({ modifier: Modifier.position("relative") }, () => {
      IconButton({
        contentDescription: "Desk lamp, more",
        onClick: () => { isOpen.value = true; },
        modifier: Modifier.attrs({
          "aria-haspopup": "menu", "aria-expanded": String(isOpen.value),
        }),
      }, () => SvgIcon(MORE));
      Menu({
        open: isOpen.value, contentDescription: "Desk lamp",
        onDismissRequest: () => { isOpen.value = false; },
      }, () => {
        MenuItem({ onClick: choose("Rename"), hint: "F2" }, () => {
          ListItemIcon(() => SvgIcon(PEN, { fontSize: "small" }));
          ListItemText("Rename");
        });
        MenuItem({ onClick: choose("Copy") }, () => {
          ListItemIcon(() => SvgIcon(COPY, { fontSize: "small" }));
          ListItemText("Copy");
        });
        MenuItem({ enabled: false, onClick: () => {} }, () => {
          ListItemText("Give back", { inset: true });
        });
        Divider();
        MenuItem({ onClick: choose("Delete") }, () => {
          ListItemText("Delete", { inset: true });
        });
      });
    });
    Typography(`Chosen: ${last.value}`, {
      modifier: Modifier.attr("role", "status"),
    });
  });
};
export default Actions;
