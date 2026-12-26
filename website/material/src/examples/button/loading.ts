import {
  mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";
import { Button, Stack, SvgIcon, Typography } from "compose-typescript/material";

const SAVE =
  "M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7zM12 19a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H5V5h10z";

const Loading = () => {
  const isSaving = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const save = () =>
    scope.launch(async () => {
      isSaving.value = true;
      await new Promise((done) => setTimeout(done, 1500));
      isSaving.value = false;
    });
  Stack({ direction: "row", spacing: 2, wrap: true }, () => {
    Button(
      {
        variant: "contained",
        onClick: save,
        loading: isSaving.value,
        loadingLabel: "Saving",
      },
      () => Typography("Save"),
    );
    // Here the spinner takes the place of the icon, and the words stay.
    Button(
      {
        variant: "outlined",
        startIcon: () => SvgIcon(SAVE),
        loadingPosition: "start",
        loading: isSaving.value,
        onClick: save,
      },
      () => Typography("Save a copy"),
    );
    Button({ variant: "contained", enabled: false }, () =>
      Typography("Not now"),
    );
  });
};
export default Loading;
