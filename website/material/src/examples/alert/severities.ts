import { Alert, Stack, Typography } from "compose-typescript/material";

// These are part of the page from the start, so nobody is interrupted by them.
const role = "none";

const Severities = () => {
  Stack({ spacing: 2 }, () => {
    Alert({ severity: "success", role }, () => Typography("The lamp works again."));
    Alert({ severity: "info", role }, () => Typography("We open at 10."));
    Alert({ severity: "warning", role, variant: "outlined" }, () =>
      Typography("Two of five tables are still free."),
    );
    Alert({ severity: "error", role, variant: "filled" }, () =>
      Typography("Do not plug in anything that is wet."),
    );
  });
};
export default Severities;
