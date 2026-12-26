import { key } from "compose-typescript";
import {
  Button, Stack, Tooltip, Typography, type TooltipPlacement,
} from "compose-typescript/material";

const PLACES: TooltipPlacement[] = ["top", "end", "bottom-start", "start"];

const Sides = () => {
  Stack({ direction: "row", spacing: 2, wrap: true }, () => {
    for (const placement of PLACES) key(placement, () => {
      Tooltip({ title: "The hall opens at 10", placement, arrow: true }, () =>
        Button({ variant: "outlined", onClick: () => {} }, () =>
          Typography(placement),
        ),
      );
    });
    Tooltip(
      {
        title: "The hall opens at 10, and tea is ready at 11",
        // It can look like anything. Screen readers read the title.
        tooltip: () => {
          Typography("The hall opens at 10", { variant: "body2" });
          Typography("Tea is ready at 11", { variant: "caption" });
        },
      },
      () =>
        Button({ variant: "outlined", onClick: () => {} }, () =>
          Typography("Two lines"),
        ),
    );
  });
};
export default Sides;
