import { key } from "compose-typescript";
import { Button, ButtonGroup, Stack, Typography } from "compose-typescript/material";

const VARIANTS = ["outlined", "contained", "text"] as const;

const Variants = () => {
  Stack({ spacing: 2, alignItems: "flex-start" }, () => {
    for (const variant of VARIANTS) key(variant, () => {
      ButtonGroup({ variant, contentDescription: "This repair" }, () => {
        Button({ onClick: () => {} }, () => Typography("Copy"));
        Button({ onClick: () => {} }, () => Typography("Print"));
        Button({ onClick: () => {} }, () => Typography("Share"));
      });
    });
  });
};
export default Variants;
