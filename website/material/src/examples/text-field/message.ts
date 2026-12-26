import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  IconButton, Stack, SvgIcon, TextField,
} from "compose-typescript/material";

const CLOSE =
  "M18.300 5.700a1 1 0 0 0-1.400 0L12 10.600 7.100 5.700a1 1 0 0 0-1.400 1.400l4.900 4.900-4.900 4.900a1 1 0 0 0 1.400 1.400l4.900-4.900 4.900 4.900a1 1 0 0 0 1.400-1.400L13.400 12l4.900-4.900a1 1 0 0 0 0-1.400z";

const Message = () => {
  const thing = remember(() => mutableStateOf("Lamp"));
  const weight = remember(() => mutableStateOf("40"));
  const clear = () =>
    IconButton(
      {
        contentDescription: "Clear",
        edge: "end",
        onClick: () => (thing.value = ""),
      },
      () => SvgIcon(CLOSE),
    );
  Stack({ spacing: 2, modifier: Modifier.widthIn({ max: 360 }) }, () => {
    TextField({
      label: "What is broken?",
      value: thing.value,
      onValueChange: (text) => (thing.value = text),
      required: true,
      error: thing.value ? null : "Say what you bring.",
      helperText: "One word is enough.",
      endAdornment: thing.value ? clear : undefined,
    });
    TextField({
      label: "Weight",
      value: weight.value,
      onValueChange: (text) => (weight.value = text),
      inputMode: "decimal",
      endAdornment: "kg",
      error: Number(weight.value) > 25 ? "Our tables carry 25 kg." : null,
    });
  });
};
export default Message;
