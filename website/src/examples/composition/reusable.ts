import {
  Arrangement, Column, Modifier, ReusableContent, ReusableContentHost, Row,
  mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text, TextField } from "compose-typescript/ui";

const Note = (label: string) => {
  const text = remember(() => mutableStateOf(""));
  TextField({
    label,
    value: text.value,
    onValueChange: (value) => (text.value = value),
  });
};

const Notes = () => {
  const day = remember(() => mutableStateOf(1));
  const isShown = remember(() => mutableStateOf(true));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 360 }),
      verticalArrangement: Arrangement.spacedBy(12),
      horizontalAlignment: "stretch",
    },
    () => {
      ReusableContentHost(isShown.value, () => {
        // Another day starts with an empty note, in the same elements.
        ReusableContent(day.value, () => Note(`Note for day ${day.value}`));
      });
      Row({ horizontalArrangement: Arrangement.spacedBy(10) }, () => {
        Button({ variant: "outlined", onClick: () => day.value++ }, () =>
          Text("Next day"),
        );
        Button(
          { variant: "text", onClick: () => (isShown.value = !isShown.value) },
          () => Text(isShown.value ? "Put away" : "Take out"),
        );
      });
    },
  );
};
export default Notes;
