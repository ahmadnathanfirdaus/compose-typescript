import { Modifier } from "compose-typescript";
import { Skeleton, Stack, Typography } from "compose-typescript/material";

const Shapes = () => {
  Stack({ direction: "row", spacing: 3, wrap: true, alignItems: "center" }, () => {
    Skeleton({ variant: "circular", width: 56, height: 56 });
    Skeleton({ variant: "rectangular", width: 96, height: 56 });
    Skeleton({ variant: "rounded", width: 96, height: 56, animation: "wave" });
    // As high as a line of the text around it.
    Typography({ variant: "h4", as: "div", modifier: Modifier.width(120) }, () =>
      Skeleton(),
    );
  });
};
export default Shapes;
