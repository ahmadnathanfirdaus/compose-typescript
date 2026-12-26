import { Rating, Stack, Typography } from "compose-typescript/material";

const Show = () => {
  Stack({ direction: "row", spacing: 1, alignItems: "center" }, () => {
    Rating({ label: "Average", value: 4.3, precision: 0.1, size: "small" });
    Typography("4.3 from 57 people", { variant: "body2", color: "textSecondary" });
  });
};
export default Show;
