import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { BasicBarChart } from "compose-typescript/charts";
import {
  Colors, SegmentedButton, SingleChoiceSegmentedButtonRow, Text,
} from "compose-typescript/ui";

const YEARS = [
  { year: "2023", books: 340, games: 120 },
  { year: "2024", books: 410, games: 260 },
  { year: "2025", books: 380, games: 390 },
  { year: "2026", books: 520, games: 450 },
];
const COLORS = [Colors.primary, Colors.muted];
const KINDS = ["Next to each other", "Stacked", "100 %"] as const;

const Bars = () => {
  const kind = remember(() => mutableStateOf<(typeof KINDS)[number]>(KINDS[0]));
  SingleChoiceSegmentedButtonRow({ label: "Kind" }, () => {
    for (const each of KINDS) key(each, () => SegmentedButton({
      selected: kind.value === each, onClick: () => (kind.value = each),
    }, () => Text(each)));
  });
  BasicBarChart({
    contentDescription: "Books and games sold per year",
    data: YEARS,
    x: (row) => row.year,
    series: [
      { name: "Books", value: (row) => row.books },
      { name: "Games", value: (row) => row.games },
    ],
    stacked: kind.value === "Stacked" || (kind.value === "100 %" && "percent"),
    seriesModifier: ({ index }) => Modifier.color(COLORS[index]),
    barModifier: ({ isFaded }) => Modifier.css({ opacity: isFaded ? "0.4" : "1" }),
    barRadius: 4, maxBarSize: 40, barGap: 2, stackGap: 2,
    axisModifier: Modifier.css({ "font-size": "13px" }),
    tooltipModifier: Modifier.padding(10).borderRadius(8)
      .background(Colors.surface).color(Colors.onSurface).border(1, Colors.outline),
  });
};

export default Bars;
