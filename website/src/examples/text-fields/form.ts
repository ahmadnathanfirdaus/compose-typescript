import {
  Arrangement, Column, Form, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text, TextField } from "compose-typescript/ui";

const SignUp = () => {
  const email = remember(() => mutableStateOf(""));
  const error = remember(() => mutableStateOf<string | null>(null));
  const sentTo = remember(() => mutableStateOf<string | null>(null));
  const submit = () => {
    error.value = email.value.includes("@")
      ? null
      : "An email address has an @ in it";
    if (!error.value) sentTo.value = email.value;
  };
  // Enter submits it, because it is a real form.
  Form(
    {
      label: "Newsletter",
      onSubmit: submit,
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
    },
    () => {
      Column(
        {
          modifier: Modifier.fillMaxWidth(),
          verticalArrangement: Arrangement.spacedBy(14),
          horizontalAlignment: "stretch",
        },
        () => {
          TextField({
            label: "Email",
            type: "email",
            autocomplete: "email",
            required: true,
            value: email.value,
            error: error.value,
            onValueChange: (text) => (email.value = text),
          });
          Button({ type: "submit" }, () => Text("Subscribe"));
          if (sentTo.value)
            Text(`A real app would now write to ${sentTo.value}.`, {
              modifier: Modifier.attr("role", "status"),
            });
        },
      );
    },
  );
};
export default SignUp;
