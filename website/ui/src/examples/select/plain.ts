import {
  Arrangement, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Select } from "compose-typescript/ui";

const CITIES = [
  {
    label: "Java",
    options: [
      { value: "bandung", label: "Bandung" },
      { value: "surabaya", label: "Surabaya" },
    ],
  },
  { label: "Sumatra", options: [{ value: "medan", label: "Medan" }] },
];

const Delivery = () => {
  const city = remember(() => mutableStateOf(""));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      Select({
        label: "Deliver to",
        placeholder: "Choose a city",
        options: CITIES,
        value: city.value,
        onValueChange: (value) => (city.value = value),
      });
      Select({
        label: "Switched off",
        options: [{ value: "a", label: "Only one choice" }],
        value: "a",
        enabled: false,
        onValueChange: () => {},
      });
    },
  );
};
export default Delivery;
