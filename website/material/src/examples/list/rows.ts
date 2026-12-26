import {
  IconButton, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  ListSubheader, Paper, SvgIcon,
} from "compose-typescript/material";

const BULB =
  "M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM9 19h6v1.500a1.500 1.500 0 0 1-1.500 1.500h-3A1.500 1.500 0 0 1 9 20.500z";
const CLOCK =
  "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM11 7h2v4.600l3.500 2-1 1.700-4.500-2.600z";
const UMBRELLA =
  "M12 2a10 10 0 0 1 10 10h-9v7a3 3 0 0 1-6 0h2a1 1 0 0 0 2 0v-7H2A10 10 0 0 1 12 2z";
const DELETE =
  "M6 19c0 1.100.9 2 2 2h8c1.100 0 2-.9 2-2V7H6v12zM19 4h-3.500l-1-1h-5l-1 1H5v2h14z";

const Rows = () => {
  Paper({ variant: "outlined" }, () => {
    List({ subheader: () => ListSubheader("On the bench", { as: "h2" }) }, () => {
      // It can be pressed, and has a button of its own at the end.
      ListItem(
        {
          disablePadding: true,
          secondaryAction: () =>
            IconButton(
              {
                contentDescription: "Remove the lamp",
                edge: "end",
                onClick: () => {},
              },
              () => SvgIcon(DELETE),
            ),
        },
        () =>
          ListItemButton({ onClick: () => {} }, () => {
            ListItemIcon(() => SvgIcon(BULB));
            ListItemText("Desk lamp", { secondary: "Flickers" });
          }),
      );
      // It only says something.
      ListItem(() => {
        ListItemIcon(() => SvgIcon(CLOCK));
        ListItemText("Wall clock", { secondary: "Ten minutes late every day" });
      });
      ListItem(() => {
        ListItemIcon(() => SvgIcon(UMBRELLA));
        ListItemText("Umbrella", { secondary: "One rib is loose" });
      });
    });
  });
};
export default Rows;
