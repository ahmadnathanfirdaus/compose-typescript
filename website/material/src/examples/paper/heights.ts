import { Modifier, key } from "compose-typescript";
import { Paper, Stack, Typography } from "compose-typescript/material";

const HEIGHTS = [0, 1, 3, 8, 24] as const;
const PLACE = Modifier.width(96)
  .height(72)
  .css({ display: "grid", "place-items": "center" });

const Heights = () => {
  Stack({ direction: "row", spacing: 3, wrap: true }, () => {
    for (const elevation of HEIGHTS) key(elevation, () => {
      Paper({ elevation, modifier: PLACE }, () => Typography(elevation));
    });
    Paper({ variant: "outlined", modifier: PLACE }, () => Typography("outlined"));
    Paper({ square: true, elevation: 3, modifier: PLACE }, () =>
      Typography("square"),
    );
  });
};
export default Heights;
