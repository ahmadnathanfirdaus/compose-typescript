import { Modifier } from "compose-typescript";
import {
  Button, Divider, Paper, Stack, Typography,
} from "compose-typescript/material";

const Places = () => {
  Paper({ variant: "outlined" }, () => {
    Stack({ direction: "row", spacing: 2, alignItems: "center", wrap: true }, () => {
      Button({ onClick: () => {} }, () => Typography("Lamps"));
      Divider({ orientation: "vertical", variant: "middle", flexItem: true });
      Button({ onClick: () => {} }, () => Typography("Radios"));
      Divider({ orientation: "vertical", variant: "middle", flexItem: true });
      Button({ onClick: () => {} }, () => Typography("Clocks"));
    });
    Divider();
    Stack({ spacing: 2, modifier: Modifier.padding({ vertical: 16 }) }, () => {
      Typography("Bring it yourself on Saturday.", { align: "center" });
      Divider({}, () => Typography("or", { variant: "body2" }));
      Typography("Send it to us before Friday.", { align: "center" });
    });
  });
};
export default Places;
