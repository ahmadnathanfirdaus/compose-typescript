import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Alert, AlertTitle, Button, Collapse, Stack, Typography,
} from "compose-typescript/material";

const Closing = () => {
  const isShown = remember(() => mutableStateOf(false));
  Stack({ spacing: 2 }, () => {
    Button(
      {
        variant: "outlined",
        modifier: Modifier.css({ "align-self": "flex-start" }),
        enabled: !isShown.value,
        onClick: () => (isShown.value = true),
      },
      () => Typography("Save my place"),
    );
    // What is closed is not on the page, so opening it is news.
    Collapse(isShown.value, () => {
      Alert(
        {
          severity: "error",
          onClose: () => (isShown.value = false),
          closeText: "Close",
        },
        () => {
          AlertTitle("Your place is not saved");
          Typography("All tables are taken at 10. Try 11 or later.");
        },
      );
    });
  });
};
export default Closing;
