import {
  Arrangement, Column, mutableStateOf, remember,
} from "compose-typescript";
import { Rating, Text } from "compose-typescript/ui";

const Food = () => {
  const stars = remember(() => mutableStateOf(0));
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Rating({
      label: "How was the food?",
      value: stars.value,
      onValueChange: (value) => (stars.value = value),
    });
    Text("3.4 from 28 guests");
    Rating({ label: "Average", value: 3.4 });
  });
};
export default Food;
