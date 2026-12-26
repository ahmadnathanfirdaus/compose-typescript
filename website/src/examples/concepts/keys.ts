import {
  Arrangement, Column, Row, key, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const Guest = (name: string) => {
  const isHere = remember(() => mutableStateOf(false));
  Row(
    {
      horizontalArrangement: Arrangement.spacedBy(12),
      verticalAlignment: "center",
    },
    () => {
      Button(
        {
          size: "small",
          variant: "outlined",
          onClick: () => (isHere.value = !isHere.value),
        },
        () => Text(isHere.value ? "Here" : "Expected"),
      );
      Text(name);
    },
  );
};

const GuestList = () => {
  const names = remember(() => mutableStateOf(["Ayu", "Budi", "Citra"]));
  Column({ verticalArrangement: Arrangement.spacedBy(8) }, () => {
    // With key(), what a row remembers follows the person and not the position.
    for (const name of names.value) key(name, () => Guest(name));
    Button({ onClick: () => (names.value = names.value.toReversed()) }, () =>
      Text("Turn the list around"),
    );
  });
};
export default GuestList;
