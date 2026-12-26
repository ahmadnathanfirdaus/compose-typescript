import { mutableStateOf, remember } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const counter = () => {
  const count = remember(() => mutableStateOf(0));
  Text(`${count.value}`);
};
