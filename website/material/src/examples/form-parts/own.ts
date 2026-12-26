import {
  Element, Modifier, mutableStateOf, remember, rememberField,
} from "compose-typescript";
import {
  Checkbox, FormControlLabel, FormHelperText, FormLabel, Link, Stack, Typography,
} from "compose-typescript/material";

const Own = () => {
  const color = remember(() => mutableStateOf("#1976d2"));
  const agreed = remember(() => mutableStateOf(false));
  const field = rememberField({
    label: "Color of the poster",
    supportingText: "People see it from across the street.",
  });
  Stack({ spacing: 3, alignItems: "flex-start" }, () => {
    Stack({ spacing: 0.5, alignItems: "flex-start" }, () => {
      FormLabel(field.label, { field });
      Element("input", {
        attrs: { type: "color", value: color.value },
        on: { input: (e) => (color.value = e.currentTarget.value) },
        modifier: Modifier.width(72).height(40).then(field.controlModifier),
      });
      FormHelperText(field.message, { field });
    });
    FormControlLabel(
      {
        label: () => {
          Typography("I have read ");
          Link({ href: "/components" }, () => Typography("the rules of the hall"));
        },
      },
      () => {
        Checkbox({
          checked: agreed.value,
          onCheckedChange: (on) => (agreed.value = on),
        });
      },
    );
  });
};
export default Own;
