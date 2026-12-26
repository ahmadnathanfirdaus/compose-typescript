import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Stack, TextField } from "compose-typescript/material";

const VARIANTS = ["outlined", "filled", "standard"] as const;

const Variants = () => {
  const name = remember(() => mutableStateOf(""));
  Stack({ spacing: 2, modifier: Modifier.widthIn({ max: 360 }) }, () => {
    for (const variant of VARIANTS) key(variant, () => {
      TextField({
        label: `Name, ${variant}`,
        variant,
        value: name.value,
        onValueChange: (text) => (name.value = text),
      });
    });
  });
};
export default Variants;
