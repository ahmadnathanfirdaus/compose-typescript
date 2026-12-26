import { key } from "compose-typescript";
import {
  Avatar, Divider, List, ListItem, ListItemAvatar, ListItemText, Paper, Typography,
} from "compose-typescript/material";

const PEOPLE = [
  {
    name: "Ines Moreau",
    letters: "IM",
    color: "#00695c",
    knows: "Lamps, cables, and everything with a plug. Has a box of switches.",
  },
  {
    name: "Tom Baker",
    letters: "TB",
    color: "#6a1b9a",
    knows: "Radios from before 1980. Has a manual for most of them, and time.",
  },
];

const People = () => {
  Paper({ variant: "outlined" }, () => {
    List({ contentDescription: "Who helps" }, () => {
      PEOPLE.forEach(({ name, letters, color, knows }, i) => key(name, () => {
        if (i) Divider({ variant: "inset" });
        ListItem({ alignItems: "flex-start" }, () => {
          // The name is next to it, so the avatar has none.
          ListItemAvatar(() =>
            Avatar({ contentDescription: "", colors: { container: color } }, () =>
              Typography(letters),
            ),
          );
          ListItemText(name, { secondary: knows });
        });
      }));
    });
  });
};
export default People;
