import { mutableStateOf, remember, SnackbarHostState } from "compose-typescript";
import { Button, Snackbar, Stack, Typography } from "compose-typescript/material";

const Undo = () => {
  const messages = remember(() => new SnackbarHostState());
  const isOnList = remember(() => mutableStateOf(true));
  const remove = () => {
    isOnList.value = false;
    messages.show({
      text: "The toaster is off the list",
      action: { label: "Undo", onClick: () => (isOnList.value = true) },
      dismissLabel: "Close",
    });
  };
  Stack({ direction: "row", spacing: 2, wrap: true }, () => {
    Button({ variant: "outlined", enabled: isOnList.value, onClick: remove }, () =>
      Typography("Take the toaster off"),
    );
    // Without an action it goes after 5 seconds.
    Button({ onClick: () => messages.show("The list is saved") }, () =>
      Typography("Save the list"),
    );
  });
  Snackbar(messages);
};
export default Undo;
