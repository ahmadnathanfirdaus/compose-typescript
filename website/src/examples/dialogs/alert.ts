import {
  mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";
import { AlertDialog, Button, Text } from "compose-typescript/ui";

const DeleteDraft = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const isDeleting = remember(() => mutableStateOf(false));
  const isGone = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const remove = () =>
    scope.launch(async () => {
      isDeleting.value = true;
      await new Promise((done) => setTimeout(done, 1000));
      isDeleting.value = false;
      isOpen.value = false;
      isGone.value = true;
    });
  Button(
    {
      variant: "outlined",
      enabled: !isGone.value,
      onClick: () => (isOpen.value = true),
    },
    () => Text(isGone.value ? "Deleted" : "Delete the draft"),
  );
  AlertDialog({
    open: isOpen.value,
    onDismissRequest: () => (isOpen.value = false),
    title: "Delete this draft?",
    text: "It cannot be brought back.",
    confirmLabel: "Delete",
    dismissLabel: "Keep",
    destructive: true,
    pending: isDeleting.value,
    onConfirm: remove,
  });
};
export default DeleteDraft;
