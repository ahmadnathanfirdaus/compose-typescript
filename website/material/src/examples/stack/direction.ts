import { Modifier, key } from "compose-typescript";
import { Divider, Paper, Stack, Typography } from "compose-typescript/material";

const STEPS = ["Look at it", "Repair it", "Try it out"];

const Direction = () => {
  Stack({ spacing: 3 }, () => {
    Stack(
      { direction: { xs: "column", sm: "row" }, spacing: { xs: 1, sm: 2 } },
      () => {
        for (const step of STEPS) key(step, () => {
          Paper({ modifier: Modifier.padding(12).weight(1) }, () =>
            Typography(step),
          );
        });
      },
    );
    Divider();
    Stack(
      { direction: "row", justifyContent: "space-between", alignItems: "center" },
      () => {
        Typography("Table 3", { variant: "h6", as: "div" });
        Typography("Free from 12:00", { variant: "body2", color: "textSecondary" });
      },
    );
  });
};
export default Direction;
