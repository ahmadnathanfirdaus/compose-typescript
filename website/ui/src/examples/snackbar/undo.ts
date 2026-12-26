import { mutableStateOf, remember, SnackbarHostState } from "compose-typescript";
import {
  Button, SnackbarHost, Text,
} from "compose-typescript/ui";

const Archive = () => {
  const snackbar = remember(() => new SnackbarHostState());
  const isArchived = remember(() => mutableStateOf(false));
  const archive = () => {
    isArchived.value = true;
    snackbar.show({
      text: "Archived",
      action: { label: "Undo", onClick: () => (isArchived.value = false) },
    });
  };
  Button({ enabled: !isArchived.value, onClick: archive }, () =>
    Text(isArchived.value ? "Archived" : "Archive"),
  );
  SnackbarHost(snackbar);
};
export default Archive;
