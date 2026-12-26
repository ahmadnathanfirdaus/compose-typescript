import { Modifier, key } from "compose-typescript";
import { Fab, Stack, SvgIcon, Typography } from "compose-typescript/material";

const EDIT =
  "M4 16.500V20h3.500L18 9.500 14.500 6zM19.500 8l1-1a1.400 1.400 0 0 0 0-2L19 3.500a1.400 1.400 0 0 0-2 0l-1 1z";
const SIZES = ["small", "medium", "large"] as const;

const Sizes = () => {
  Stack({ direction: "row", spacing: 2, alignItems: "center", wrap: true }, () => {
    for (const size of SIZES) key(size, () => {
      Fab({ size, contentDescription: `Edit, ${size}`, onClick: () => {} }, () =>
        SvgIcon(EDIT),
      );
    });
    Fab({ variant: "extended", color: "secondary", onClick: () => {} }, () => {
      SvgIcon(EDIT, { modifier: Modifier.margin({ right: 8 }) });
      Typography("Write");
    });
  });
};
export default Sizes;
