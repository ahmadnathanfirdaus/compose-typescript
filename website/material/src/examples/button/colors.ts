import { key } from "compose-typescript";
import { Button, Stack, Typography } from "compose-typescript/material";

const COLORS = ["primary", "secondary", "success", "error"] as const;
const SIZES = ["small", "medium", "large"] as const;

const Colors = () => {
  Stack({ spacing: 3 }, () => {
    Stack({ direction: "row", spacing: 2, wrap: true }, () => {
      for (const color of COLORS) key(color, () => {
        Button({ variant: "contained", color, onClick: () => {} }, () =>
          Typography(color),
        );
      });
    });
    Stack({ direction: "row", spacing: 2, wrap: true, alignItems: "center" }, () => {
      for (const size of SIZES) key(size, () => {
        Button({ variant: "outlined", size, onClick: () => {} }, () =>
          Typography(size),
        );
      });
    });
  });
};
export default Colors;
