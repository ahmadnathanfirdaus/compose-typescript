import {
  Form, Modifier, Rules, mutableStateOf, remember, rememberFormState,
} from "compose-typescript";
import {
  Button, Checkbox, FormGroup, Radio, RadioGroup, Stack, TextField, Typography,
} from "compose-typescript/material";

const Register = () => {
  const sent = remember(() => mutableStateOf(""));
  const form = rememberFormState({
    initial: { name: "", hour: "", lamp: false, radio: false },
    rules: {
      name: Rules.required("Whom should we call?"),
      hour: Rules.required("Choose an hour."),
      lamp: (lamp, { values }) =>
        lamp || values.radio ? null : "Bring one thing at least.",
    },
    onSubmit: ({ name, hour }) => {
      sent.value = `${name} comes at ${hour}.`;
    },
  });
  Form({ state: form, label: "Repair day" }, () => {
    Stack(
      { spacing: 3, modifier: Modifier.widthIn({ max: 420 }) },
      () => {
        TextField({ label: "Name", required: true, ...form.field("name") });
        RadioGroup(
          { label: "Hour", row: true, required: true, ...form.field("hour") },
          () => {
            Radio({ value: "10:00", label: "10:00" });
            Radio({ value: "14:00", label: "14:00" });
          },
        );
        // The rule belongs to the group, so its message does too.
        const { error, ...lamp } = form.field("lamp");
        FormGroup({ label: "What do you bring?", error }, () => {
          Checkbox({ label: "A lamp", ...lamp });
          Checkbox({ label: "A radio", ...form.field("radio") });
        });
        Button({ type: "submit", variant: "contained" }, () =>
          Typography("Register"),
        );
        Typography(sent.value, {
          modifier: Modifier.semantics({ role: "status" }),
        });
      },
    );
  });
};
export default Register;
