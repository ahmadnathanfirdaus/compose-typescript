import { Modifier, key } from "compose-typescript";
import { Colors, Container, Stack, Typography } from "compose-typescript/material";

const WIDTHS = ["xs", "sm", "md"] as const;

const Widths = () => {
  Stack({ spacing: 1 }, () => {
    for (const maxWidth of WIDTHS) key(maxWidth, () => {
      Container(
        { maxWidth, modifier: Modifier.background(Colors.actionSelected) },
        () => Typography(maxWidth, { align: "center" }),
      );
    });
  });
};
export default Widths;
