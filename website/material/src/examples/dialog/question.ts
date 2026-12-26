import { mutableStateOf, remember } from "compose-typescript";
import {
  Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Typography,
} from "compose-typescript/material";

const Question = () => {
  const isAsking = remember(() => mutableStateOf(false));
  const close = () => (isAsking.value = false);
  Button({ variant: "outlined", onClick: () => (isAsking.value = true) }, () =>
    Typography("Give up on the radio"),
  );
  Dialog(
    { open: isAsking.value, onDismissRequest: close, role: "alertdialog" },
    () => {
      DialogTitle("Throw the radio away?");
      DialogContent(() =>
        DialogContentText("Its parts go to other radios. It cannot be put back."),
      );
      DialogActions(() => {
        Button({ onClick: close }, () => Typography("Keep it"));
        Button({ onClick: close, color: "error" }, () => Typography("Throw away"));
      });
    },
  );
};
export default Question;
