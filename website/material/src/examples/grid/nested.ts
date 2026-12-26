import { Modifier, key } from "compose-typescript";
import { Grid, Paper, Typography } from "compose-typescript/material";

const HELPERS = ["Ana", "Budi", "Citra"];

const Nested = () => {
  Grid({ container: true, spacing: { xs: 1, md: 2 }, columns: 6 }, () => {
    Grid({ size: 2, offset: 1 }, () => {
      Typography("Table 1", { variant: "h6", as: "h3" });
    });
    // An item that holds items of its own. It has three columns of its own.
    Grid({ size: 3, container: true, spacing: 1, columns: 3 }, () => {
      for (const name of HELPERS) key(name, () => {
        Grid({ size: { xs: 3, sm: 1 } }, () => {
          Paper({ modifier: Modifier.padding(8) }, () => {
            Typography(name, { variant: "body2", align: "center" });
          });
        });
      });
    });
  });
};
export default Nested;
