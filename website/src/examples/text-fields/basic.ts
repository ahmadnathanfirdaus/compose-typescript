import {
  Arrangement, Column, Icon, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import {
  FieldIconButton, SecureTextField, TextArea, TextField,
} from "compose-typescript/ui";

const CLOSE = ["M6 6l12 12", "M18 6L6 18"];

const Fields = () => {
  const name = remember(() => mutableStateOf(""));
  const password = remember(() => mutableStateOf(""));
  const bio = remember(() => mutableStateOf(""));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      TextField({
        label: "Name",
        value: name.value,
        onValueChange: (text) => (name.value = text),
        autocomplete: "name",
        supportingText: "As it should be on the badge",
        trailingIcon: name.value
          ? () =>
              FieldIconButton(
                {
                  contentDescription: "Clear the name",
                  onClick: () => (name.value = ""),
                },
                () => Icon(CLOSE, { size: 18 }),
              )
          : undefined,
      });
      SecureTextField({
        label: "Password",
        value: password.value,
        onValueChange: (text) => (password.value = text),
        showLabel: "Show password",
        autocomplete: "new-password",
        error:
          password.value && password.value.length < 8
            ? "At least 8 characters"
            : null,
      });
      TextArea({
        label: "About you",
        value: bio.value,
        onValueChange: (text) => (bio.value = text),
        autoGrow: true,
        maxRows: 5,
        maxLength: 160,
        showCounter: true,
        counterLabel: (used, max) => `${max - used} characters left`,
      });
    },
  );
};
export default Fields;
