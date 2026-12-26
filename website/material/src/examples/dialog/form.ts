import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Stack, TextField, Typography,
} from "compose-typescript/material";

const Form = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const thing = remember(() => mutableStateOf(""));
  const problem = remember(() => mutableStateOf(""));
  const close = () => (isOpen.value = false);
  Button({ variant: "contained", onClick: () => (isOpen.value = true) }, () =>
    Typography("Bring something"),
  );
  Dialog(
    {
      open: isOpen.value,
      onDismissRequest: close,
      fullWidth: true,
      maxWidth: "xs",
      fullScreen: { xs: true, sm: false },
      // One press next to it would lose what people wrote.
      dismissOnClickOutside: false,
    },
    () => {
      DialogTitle("What do you bring?");
      DialogContent({ dividers: true }, () => {
        DialogContentText("So the right people are there on Saturday.");
        Stack({ spacing: 2, modifier: Modifier.padding({ top: 16 }) }, () => {
          TextField({
            label: "Thing",
            fullWidth: true,
            value: thing.value,
            onValueChange: (text) => (thing.value = text),
          });
          TextField({
            label: "What is wrong with it",
            fullWidth: true,
            multiline: true,
            rows: 3,
            value: problem.value,
            onValueChange: (text) => (problem.value = text),
          });
        });
      });
      DialogActions(() => {
        Button({ onClick: close }, () => Typography("Cancel"));
        Button({ onClick: close, enabled: thing.value !== "" }, () =>
          Typography("Bring it"),
        );
      });
    },
  );
};
export default Form;
