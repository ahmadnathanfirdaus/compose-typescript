import {
  Arrangement, Column, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const Counter = () => {
  const count = remember(() => mutableStateOf(0));

  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(`Pressed ${count.value} times`);
    Button({ onClick: () => count.value++ }, () => Text("Add one"));
  });
};
export default Counter;
