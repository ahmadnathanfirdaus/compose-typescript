import {
  Arrangement, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { RadioGroup, Select } from "compose-typescript/ui";

const SIZES = [
  { value: "s", label: "Small" },
  { value: "m", label: "Medium" },
  { value: "l", label: "Large" },
];
const CITIES = ["Bandung", "Medan", "Surabaya", "Yogyakarta"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

const Order = () => {
  const size = remember(() => mutableStateOf("m"));
  const city = remember(() => mutableStateOf(""));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 360 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      RadioGroup({
        label: "Size",
        options: SIZES,
        value: size.value,
        onValueChange: (value) => (size.value = value),
      });
      Select({
        label: "Deliver to",
        placeholder: "Choose a city",
        options: CITIES,
        value: city.value,
        onValueChange: (value) => (city.value = value),
      });
    },
  );
};
export default Order;
