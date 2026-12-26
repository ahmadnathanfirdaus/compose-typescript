import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Autocomplete, Stack } from "compose-typescript/material";

const HELPERS = [
  { email: "ana@example.com", name: "Ana" },
  { email: "budi@example.com", name: "Budi" },
  { email: "citra@example.com", name: "Citra" },
];

const Several = () => {
  const helpers = remember(() => mutableStateOf(["ana@example.com"]));
  const words = remember(() => mutableStateOf(["wood"]));
  Stack({ spacing: 2, modifier: Modifier.widthIn({ max: 420 }) }, () => {
    Autocomplete({
      label: "Who helps?",
      multiple: true,
      options: HELPERS,
      optionId: (helper) => helper.email,
      optionLabel: (helper) => helper.name,
      value: helpers.value,
      onValueChange: (next) => (helpers.value = next),
    });
    Autocomplete({
      label: "Words to find it by",
      multiple: true,
      freeSolo: true,
      options: ["wood", "cable", "battery", "glue"],
      value: words.value,
      onValueChange: (next) => (words.value = next),
      helperText: "Enter adds a word of your own.",
    });
  });
};
export default Several;
