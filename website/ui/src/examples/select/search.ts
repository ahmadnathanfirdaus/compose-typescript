import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { SearchableSelect } from "compose-typescript/ui";

const CITIES = [
  { id: 1, label: "Springfield", description: "Illinois" },
  { id: 2, label: "Springfield", description: "Ohio" },
  { id: 3, label: "Portland", description: "Maine" },
  { id: 4, label: "Portland", description: "Oregon" },
  { id: 5, label: "Salem", description: "Oregon" },
  { id: 6, label: "Dayton", description: "Ohio" },
];

const City = () => {
  const city = remember(() => mutableStateOf<number | null>(2));
  SearchableSelect({
    label: "City",
    placeholder: "Choose a city",
    supportingText: "Try typing: port ore",
    clearable: true,
    value: city.value,
    onValueChange: (id) => (city.value = id),
    options: CITIES,
    modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
  });
};
export default City;
