import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { TextField } from "compose-typescript/material";

const MAX = 120;

const Note = () => {
  const note = remember(() => mutableStateOf(""));
  TextField({
    label: "What happens when you switch it on?",
    multiline: true,
    rows: 2,
    maxRows: 5,
    fullWidth: true,
    maxLength: MAX,
    value: note.value,
    onValueChange: (text) => (note.value = text),
    helperText: `${note.value.length} of ${MAX}`,
    modifier: Modifier.widthIn({ max: 420 }),
  });
};
export default Note;
