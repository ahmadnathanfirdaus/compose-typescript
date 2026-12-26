import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Autocomplete } from "compose-typescript/material";

const THINGS = [
  { id: 1, label: "Desk lamp", group: "Light", description: "Bulb, cable, switch" },
  { id: 2, label: "Bicycle light", group: "Light" },
  { id: 3, label: "Kitchen radio", group: "Sound" },
  { id: 4, label: "Record player", group: "Sound", description: "Belt and needle" },
  { id: 5, label: "Toaster", group: "Kitchen" },
  { id: 6, label: "Kettle", group: "Kitchen", enabled: false },
];

const Things = () => {
  const thing = remember(() => mutableStateOf<number | null>(null));
  Autocomplete({
    label: "What is broken?",
    options: THINGS,
    value: thing.value,
    onValueChange: (id) => (thing.value = id),
    highlightMatches: true,
    labels: { empty: "We have not repaired that yet" },
    modifier: Modifier.widthIn({ max: 360 }),
  });
};
export default Things;
