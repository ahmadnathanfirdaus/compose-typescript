import {
  Arrangement, Row, mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";
import {
  Button, LoadingOverlay, SnackbarHost, SnackbarHostState, Text,
} from "compose-typescript/ui";

const Messages = () => {
  const snackbar = remember(() => new SnackbarHostState());
  const isArchived = remember(() => mutableStateOf(false));
  const isSending = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const archive = () => {
    isArchived.value = true;
    snackbar.show({
      text: "Archived",
      action: { label: "Undo", onClick: () => (isArchived.value = false) },
    });
  };
  const send = () =>
    scope.launch(async () => {
      isSending.value = true;
      await new Promise((done) => setTimeout(done, 2000));
      isSending.value = false;
      snackbar.show("Sent");
    });
  LoadingOverlay({ active: isSending.value, label: "Sending" }, () => {
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
      Button({ enabled: !isArchived.value, onClick: archive }, () =>
        Text("Archive"),
      );
      Button({ variant: "outlined", onClick: send }, () =>
        Text("Send, which takes two seconds"),
      );
    });
  });
  SnackbarHost(snackbar);
};
export default Messages;
