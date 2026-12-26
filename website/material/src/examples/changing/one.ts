import { Modifier } from "compose-typescript";
import {
  Button, Chip, Stack, SvgIcon, Typography,
} from "compose-typescript/material";

const STAR =
  "M12 17.300l6.200 3.700-1.600-7L22 9.200l-7.200-.6L12 2 9.200 8.600 2 9.200 7.500 14l-1.700 7z";

const Changed = () => {
  Stack({ direction: "row", spacing: 2, wrap: true, alignItems: "center" }, () => {
    Button({ variant: "contained", onClick: () => {} }, () =>
      Typography("As it comes"),
    );
    Button({ variant: "contained", shape: 20, onClick: () => {} }, () =>
      Typography("Round"),
    );
    // The text and the darker tone below the pointer follow from the color.
    Button(
      {
        variant: "contained",
        colors: { container: "#ffd54f" },
        onClick: () => {},
      },
      () => Typography("Yellow"),
    );
    Button(
      {
        variant: "outlined",
        startIcon: () => SvgIcon(STAR),
        parts: { startIcon: Modifier.color("#b26a00") },
        textStyle: { fontWeight: 700 },
        onClick: () => {},
      },
      () => Typography("One part"),
    );
    Chip({ label: "A chip too", shape: 4, colors: { container: "#c8e6c9" } });
  });
};
export default Changed;
