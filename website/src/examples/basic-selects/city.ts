import {
  BasicSearchableSelect, BasicText, Modifier, mutableStateOf, remember,
} from "compose-typescript";

const CITIES = [
  { id: 1, label: "Springfield", description: "Illinois" },
  { id: 2, label: "Springfield", description: "Ohio" },
  { id: 3, label: "Portland", description: "Maine" },
  { id: 4, label: "Portland", description: "Oregon" },
];
const line = "1px solid currentColor";

const City = () => {
  const city = remember(() => mutableStateOf<number | null>(null));
  BasicSearchableSelect(
    {
      label: "City",
      placeholder: "Choose a city",
      value: city.value,
      onValueChange: (id) => (city.value = id),
      options: CITIES,
      modifier: Modifier.padding(12).css({ border: line, "min-width": "14rem" }),
      panelModifier: Modifier.background("Canvas").css({ border: line }),
      searchModifier: Modifier.padding(12).css({ "border-bottom": line }),
      optionModifier: (_option, { isActive }) =>
        Modifier.padding(12).background(isActive ? "Highlight" : "transparent")
          .color(isActive ? "HighlightText" : "inherit"),
    },
    ({ text }) => BasicText(text),
  );
};
export default City;
