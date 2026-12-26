import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  ToggleButton, ToggleButtonGroup, Typography,
} from "compose-typescript/material";
import { BarChart } from "compose-typescript/material/charts";

const LIBRARIES = [
  { name: "Harbour library", books: 5200, films: 1300, music: 900 },
  { name: "Library at the old station", books: 3900, films: 2100, music: 400 },
  { name: "Hill road", books: 1700, films: 600, music: 700 },
];
const KINDS = ["Stacked", "Shares", "Lying"] as const;

const Kinds = () => {
  const kind = remember(() => mutableStateOf<(typeof KINDS)[number]>("Stacked"));
  ToggleButtonGroup({
    contentDescription: "Kind", exclusive: true, required: true, size: "small",
    value: kind.value, modifier: Modifier.margin({ bottom: 24 }),
    onValueChange: (next) => { kind.value = next as (typeof KINDS)[number]; },
  }, () => {
    for (const each of KINDS) key(each, () =>
      ToggleButton({ value: each }, () => Typography(each)),
    );
  });
  BarChart({
    title: "Loans per library", valueLabels: true,
    data: LIBRARIES, x: (row) => row.name,
    stacked: kind.value === "Shares" ? "percent" : true,
    orientation: kind.value === "Lying" ? "horizontal" : "vertical",
    maxBarSize: 56,
    series: [
      { name: "Books", value: (row) => row.books },
      { name: "Films", value: (row) => row.films },
      { name: "Music", value: (row) => row.music },
    ],
  });
};
export default Kinds;
