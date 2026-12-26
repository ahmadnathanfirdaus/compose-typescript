import { Modifier } from "compose-typescript";
import { Grid, Paper, Typography } from "compose-typescript/material";

const Area = (name: string, columns: string) => {
  Paper({ variant: "outlined", modifier: Modifier.padding(16) }, () => {
    Typography(name, { variant: "subtitle2", as: "div" });
    Typography(columns, { variant: "body2", color: "textSecondary" });
  });
};

const Page = () => {
  Grid({ container: true, spacing: 2 }, () => {
    Grid({ size: 12 }, () => Area("Opening hours", "12"));
    Grid({ size: { xs: 12, sm: 8 } }, () => Area("Tables", "12, from sm 8"));
    Grid({ size: { xs: 12, sm: 4 } }, () => Area("Helpers", "12, from sm 4"));
    Grid({ size: { xs: 6, sm: "grow" } }, () => Area("Way", "6, from sm grow"));
    Grid({ size: { xs: 6, sm: 3 } }, () => Area("Tools", "6, from sm 3"));
  });
};
export default Page;
