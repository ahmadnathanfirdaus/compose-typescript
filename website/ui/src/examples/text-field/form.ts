import {
  Arrangement, Column, Form, Modifier, Rules, mutableStateOf, remember,
  rememberFormState,
} from "compose-typescript";
import { Button, Checkbox, Text, TextField } from "compose-typescript/ui";

/** Stands in for a server that already knows one address. */
const signUp = async (email: string) => {
  await new Promise((done) => setTimeout(done, 800));
  return { isTaken: email.startsWith("ana@") };
};

const SignUp = () => {
  const sentTo = remember(() => mutableStateOf<string | null>(null));
  const form = rememberFormState({
    initial: { email: "", agreed: false },
    rules: {
      email: [
        Rules.required("We need this to answer you."),
        Rules.email("This is not an email address."),
      ],
      agreed: Rules.required("Please agree first."),
    },
    errorSummary: (errors) => `${errors.length} fields need another look.`,
    onSubmit: async ({ email }) => {
      if ((await signUp(email)).isTaken)
        return { errors: { email: "This address is taken. Try another one." } };
      sentTo.value = email;
    },
  });
  Form({ state: form, label: "Newsletter" }, () => {
    Column(
      {
        modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
        verticalArrangement: Arrangement.spacedBy(16),
        horizontalAlignment: "stretch",
      },
      () => {
        TextField({
          label: "Email",
          type: "email",
          autocomplete: "email",
          placeholder: "ana@example.com is taken",
          ...form.field("email"),
        });
        Checkbox({ label: "Write to me every week", ...form.field("agreed") });
        Button({ type: "submit", loading: form.isSubmitting }, () =>
          Text("Subscribe"),
        );
        if (sentTo.value)
          Text(`A real app would now write to ${sentTo.value}.`, {
            modifier: Modifier.attr("role", "status"),
          });
      },
    );
  });
};
export default SignUp;
