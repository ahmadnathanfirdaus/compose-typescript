import {
  Button, Text, mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";

const SaveButton = () => {
  const isSaving = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const save = () =>
    scope.launch(async () => {
      isSaving.value = true;
      await new Promise((done) => setTimeout(done, 1500));
      isSaving.value = false;
    });
  // The button keeps its width and the focus, and ignores presses while it works.
  Button({ onClick: save, loading: isSaving.value, loadingLabel: "Saving" }, () =>
    Text("Save changes"),
  );
};
export default SaveButton;
