import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Select, Stack } from "compose-typescript/material";

const TABLES = [
  {
    label: "By the window",
    options: [
      { value: "electric", label: "Electric things" },
      { value: "sound", label: "Radios and record players" },
    ],
  },
  {
    label: "By the door",
    options: [
      { value: "bicycles", label: "Bicycles" },
      { value: "clothes", label: "Clothes", enabled: false },
    ],
  },
];

const One = () => {
  const table = remember(() => mutableStateOf(""));
  const shared = {
    options: TABLES,
    value: table.value,
    onValueChange: (next: string) => (table.value = next),
  };
  Stack({ spacing: 2, modifier: Modifier.widthIn({ max: 360 }) }, () => {
    Select({ label: "Table", ...shared });
    Select({ label: "Table, list of the browser", native: true, ...shared });
  });
};
export default One;
