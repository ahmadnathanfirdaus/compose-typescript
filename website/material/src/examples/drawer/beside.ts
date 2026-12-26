import {
  Element, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, Colors, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Stack,
  SvgIcon, Typography,
} from "compose-typescript/material";

const FOLDERS = [
  ["Waiting", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM11 6h2v6l4 2.5-1 1.7-5-3.2z"],
  ["On the bench", "M3 7h18v3h-2v8h-2v-8H7v8H5v-8H3z"],
  ["Works again", "M18.6 5.5 20 6.9 9.5 17.4 4 11.9 5.4 10.5 9.5 14.6z"],
];
// In an app, it is as high as the screen by itself.
const inBox = Modifier.css({
  position: "static", height: "auto", "align-self": "stretch",
});

const Beside = () => {
  const isOpen = remember(() => mutableStateOf(true));
  const folder = remember(() => mutableStateOf(FOLDERS[0][0]));
  Stack({
    direction: "row",
    modifier: Modifier.css({
      border: `1px solid ${Colors.divider}`, overflow: "hidden",
    }),
  }, () => {
    Drawer({
      variant: "mini", open: isOpen.value, width: 190, modifier: inBox,
      contentDescription: "Folders",
    }, () => List({ as: "div" }, () => {
      for (const [label, icon] of FOLDERS) key(label, () =>
        ListItemButton({
          selected: folder.value === label,
          onClick: () => { folder.value = label; },
        }, () => {
          ListItemIcon(() => SvgIcon(icon));
          ListItemText(label);
        }),
      );
    }));
    Element("div", { modifier: Modifier.weight(1).padding(16) }, () => {
      Typography(folder.value, { variant: "h6", as: "h3", gutterBottom: true });
      Button({
        variant: "outlined", size: "small",
        onClick: () => { isOpen.value = !isOpen.value; },
        modifier: Modifier.attr("aria-expanded", String(isOpen.value)),
      }, () => Typography(isOpen.value ? "Only icons" : "Show names"));
    });
  });
};
export default Beside;
