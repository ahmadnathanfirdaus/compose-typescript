import {
  Arrangement, Column, Modifier, mutableStateOf, remember, rememberSuggestions,
} from "compose-typescript";
import { Autocomplete, Text } from "compose-typescript/ui";

const CITIES = [
  "Ambon",
  "Balikpapan",
  "Bandung",
  "Denpasar",
  "Jakarta",
  "Jayapura",
  "Kupang",
  "Makassar",
  "Malang",
  "Medan",
  "Padang",
  "Semarang",
  "Surabaya",
];

/** Stands in for a server that needs half a second. */
const askServer = async (query: string) => {
  await new Promise((done) => setTimeout(done, 500));
  return CITIES.filter((city) => city.toLowerCase().includes(query.toLowerCase()));
};

const Trip = () => {
  const from = remember(() => mutableStateOf("Bandung"));
  const to = remember(() => mutableStateOf(""));
  const found = rememberSuggestions(to.value, { load: askServer });
  const resultsText = (count: number) => `${count} cities`;
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      Autocomplete({
        label: "From, only cities in the list",
        accepts: "listed",
        options: CITIES,
        value: from.value,
        onValueChange: (text) => (from.value = text),
        onSelect: (city) => (from.value = city),
        isSelected: (city) => city === from.value,
        emptyText: "No city with that name",
        resultsText,
      });
      Autocomplete({
        label: "To, asked from a server",
        filter: "none",
        options: found.options,
        value: to.value,
        onValueChange: (text) => (to.value = text),
        onSelect: (city) => (to.value = city),
        loading: found.isLoading,
        loadingText: "Searching",
        emptyText: to.value ? "Nothing found" : undefined,
        resultsText,
      });
      Text(`${from.value || "?"} to ${to.value || "?"}`);
    },
  );
};
export default Trip;
