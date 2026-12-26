import {
  Column, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  HighlightedText, SearchBar, SearchSuggestion, SearchSuggestionList, Text,
} from "compose-typescript/ui";

const DISHES = [
  "Gado-gado",
  "Nasi goreng",
  "Nasi uduk",
  "Rendang",
  "Sate ayam",
  "Sate lilit",
  "Soto ayam",
];

const Menu = () => {
  const query = remember(() => mutableStateOf(""));
  const isOpen = remember(() => mutableStateOf(false));
  const chosen = remember(() => mutableStateOf("Nothing chosen"));
  const choose = (dish: string) => {
    chosen.value = dish;
    query.value = dish;
    isOpen.value = false;
  };
  const fits = DISHES.filter((dish) =>
    dish.toLowerCase().includes(query.value.toLowerCase()),
  );

  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      horizontalAlignment: "stretch",
    },
    () => {
      SearchBar(
        {
          label: "Search the menu",
          clearLabel: "Clear the search",
          closeLabel: "Close the search",
          value: query.value,
          onValueChange: (text) => (query.value = text),
          expanded: isOpen.value,
          onExpandedChange: (open) => (isOpen.value = open),
          onSearch: choose,
        },
        () => {
          SearchSuggestionList({ label: "Dishes" }, () => {
            for (const dish of fits)
              key(dish, () =>
                SearchSuggestion({ onClick: () => choose(dish) }, () =>
                  HighlightedText(dish, { query: query.value }),
                ),
              );
          });
        },
      );
      Text(chosen.value, { modifier: Modifier.padding({ top: 12 }) });
    },
  );
};
export default Menu;
