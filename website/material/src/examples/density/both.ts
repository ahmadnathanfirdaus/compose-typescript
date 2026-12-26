import { Grid, key, mutableStateOf, remember } from "compose-typescript";
import {
  Button, List, ListItem, ListItemButton, ListItemText, MaterialTheme, Stack,
  TextField, Typography,
} from "compose-typescript/material";

const DENSITIES = { Normal: "comfortable", Compact: "compact" } as const;

const Both = () => {
  const name = remember(() => mutableStateOf("Desk lamp"));
  Grid({ columns: { base: 1, sm: 2 }, gap: 32 }, () => {
    for (const [title, density] of Object.entries(DENSITIES)) key(title, () => {
      MaterialTheme({ density }, () => Stack({ spacing: 2 }, () => {
        Typography(title, { variant: "h6", as: "h3" });
        TextField({
          label: "Name",
          value: name.value,
          onValueChange: (text) => (name.value = text),
        });
        List({ disablePadding: true }, () => {
          for (const label of ["Waiting", "On the bench"]) key(label, () => {
            ListItem({ disablePadding: true }, () =>
              ListItemButton({ onClick: () => {} }, () => ListItemText(label)),
            );
          });
        });
        Button({ variant: "contained", onClick: () => {} }, () =>
          Typography("Save"),
        );
      }));
    });
  });
};
export default Both;
