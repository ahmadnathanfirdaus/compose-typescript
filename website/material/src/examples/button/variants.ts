import {
  Button, IconButton, Stack, SvgIcon, Typography,
} from "compose-typescript/material";

const SEND = "M2 21l21-9L2 3v7l15 2-15 2z";
const DELETE =
  "M6 19c0 1.100.9 2 2 2h8c1.100 0 2-.9 2-2V7H6v12zM19 4h-3.500l-1-1h-5l-1 1H5v2h14z";

const Variants = () => {
  Stack({ direction: "row", spacing: 2, wrap: true, alignItems: "center" }, () => {
    Button({ variant: "contained", onClick: () => {} }, () =>
      Typography("Contained"),
    );
    Button({ variant: "outlined", onClick: () => {} }, () =>
      Typography("Outlined"),
    );
    Button({ onClick: () => {} }, () => Typography("Text"));
    Button(
      {
        variant: "contained",
        endIcon: () => SvgIcon(SEND),
        onClick: () => {},
      },
      () => Typography("Send"),
    );
    Button({ variant: "outlined", href: "/components" }, () =>
      Typography("Goes to a page"),
    );
    IconButton({ contentDescription: "Delete", onClick: () => {} }, () =>
      SvgIcon(DELETE),
    );
  });
};
export default Variants;
