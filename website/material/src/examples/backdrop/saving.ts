import {
  mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";
import {
  Backdrop, Button, CircularProgress, Typography,
} from "compose-typescript/material";

const Saving = () => {
  const isSending = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const send = () =>
    scope.launch(async () => {
      isSending.value = true;
      await new Promise((done) => setTimeout(done, 2000));
      isSending.value = false;
    });
  Button({ variant: "contained", loading: isSending.value, onClick: send }, () =>
    Typography("Send the list"),
  );
  Backdrop({ open: isSending.value }, () =>
    CircularProgress({ contentDescription: "Sending the list", color: "inherit" }),
  );
};
export default Saving;
