import {
  Arrangement, Column, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  AssistChip, ChipGroup, FilterChip, InputChip, SuggestionChip, Text,
} from "compose-typescript/ui";

const KINDS = ["All", "Homes", "Rooms"];

const Chips = () => {
  const kind = remember(() => mutableStateOf("All"));
  const guests = remember(() => mutableStateOf(["Ayu", "Budi", "Citra"]));
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    ChipGroup({ label: "Kind of place", selection: "single" }, () => {
      for (const name of KINDS)
        key(name, () =>
          FilterChip({
            label: name,
            selected: kind.value === name,
            onClick: () => (kind.value = name),
          }),
        );
    });
    ChipGroup({ label: "Guests" }, () => {
      for (const name of guests.value)
        key(name, () =>
          InputChip({
            label: name,
            removeLabel: `Remove ${name}`,
            onRemove: () =>
              (guests.value = guests.value.filter((guest) => guest !== name)),
          }),
        );
    });
    if (!guests.value.length) Text("Nobody is coming.");
    ChipGroup({ label: "Next steps" }, () => {
      AssistChip({ label: "Add to calendar", onClick: () => {} });
      SuggestionChip({ label: "Sounds good", onClick: () => {} });
    });
  });
};
export default Chips;
