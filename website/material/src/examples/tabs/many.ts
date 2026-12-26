import { key, mutableStateOf, remember } from "compose-typescript";
import { Stack, SvgIcon, Tab, Tabs } from "compose-typescript/material";

const KINDS = [
  "Lamps", "Radios", "Clocks", "Toasters", "Bicycles", "Clothes", "Toys",
  "Computers", "Furniture",
];
const TOOLS = "M3 7h18v3h-2v8h-2v-8H7v8H5v-8H3z";
const PEOPLE =
  "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 13.5c-4 0-8 1.8-8 4.7V20h16v-1.8c0-2.9-4-4.7-8-4.7z";

const Many = () => {
  const kind = remember(() => mutableStateOf("Lamps"));
  const list = remember(() => mutableStateOf("things"));
  Stack({ spacing: 3 }, () => {
    // Arrows show where there is more. On a phone, people push the row.
    Tabs({
      contentDescription: "Kind of thing", variant: "scrollable",
      value: kind.value, onValueChange: (value) => { kind.value = value; },
    }, () => {
      for (const label of KINDS) key(label, () => Tab({ label }));
    });
    Tabs({
      contentDescription: "List", variant: "fullWidth", textColor: "secondary",
      indicatorColor: "secondary",
      value: list.value, onValueChange: (value) => { list.value = value; },
    }, () => {
      Tab({ value: "things", label: "Things", icon: () => SvgIcon(TOOLS) });
      Tab({ value: "helpers", label: "Helpers", icon: () => SvgIcon(PEOPLE) });
    });
  });
};
export default Many;
