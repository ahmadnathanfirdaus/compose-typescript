import { Button, ButtonGroup, Stack, Typography } from "compose-typescript/material";

const Vertical = () => {
  Stack({ direction: "row", spacing: 3, wrap: true, alignItems: "center" }, () => {
    ButtonGroup(
      { orientation: "vertical", contentDescription: "Order of the tables" },
      () => {
        Button({ onClick: () => {} }, () => Typography("Up"));
        Button({ onClick: () => {} }, () => Typography("Down"));
      },
    );
    ButtonGroup(
      { size: "small", color: "secondary", contentDescription: "Label" },
      () => {
        Button({ onClick: () => {} }, () => Typography("Edit"));
        // What a button says itself wins.
        Button({ color: "error", onClick: () => {} }, () => Typography("Delete"));
      },
    );
  });
};
export default Vertical;
