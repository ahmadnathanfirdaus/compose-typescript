import {
  Arrangement, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { RadioGroup } from "compose-typescript/ui";

const SIZES = [
  { value: "s", label: "Small" },
  { value: "m", label: "Medium" },
  { value: "l", label: "Large" },
];
const PLACES = [
  { value: "home", label: "To my home" },
  { value: "shop", label: "I pick it up" },
];

const Order = () => {
  const size = remember(() => mutableStateOf("m"));
  const place = remember(() => mutableStateOf(""));
  Column({ verticalArrangement: Arrangement.spacedBy(20) }, () => {
    RadioGroup({
      label: "Size",
      options: SIZES,
      value: size.value,
      onValueChange: (value) => (size.value = value),
    });
    // One choice per line.
    RadioGroup({
      label: "Where does it go?",
      options: PLACES,
      value: place.value,
      onValueChange: (value) => (place.value = value),
      error: place.value ? null : "Choose one of the two.",
      parts: { options: Modifier.css({ "flex-direction": "column" }) },
    });
  });
};
export default Order;
