import { remember, SnackbarHostState } from "compose-typescript";
import { Alert, Button, Snackbar, Typography } from "compose-typescript/material";

const InAnAlert = () => {
  const messages = remember(() => new SnackbarHostState());
  Button({ onClick: () => messages.show("The lamp works again") }, () =>
    Typography("Fix the lamp"),
  );
  Snackbar(
    messages,
    { anchorOrigin: { vertical: "bottom", horizontal: "center" } },
    ({ text }, { dismiss }) =>
      Alert({ variant: "filled", onClose: dismiss, closeText: "Close" }, () =>
        Typography(text),
      ),
  );
};
export default InAnAlert;
