import { key, mutableStateOf, remember } from "compose-typescript";
import {
  SegmentedButton, SingleChoiceSegmentedButtonRow, Text,
} from "compose-typescript/ui";
import { BarChart } from "compose-typescript/ui/charts";

const WEEK = [
  { day: "Mon", visitors: 120 }, { day: "Tue", visitors: 180 },
  { day: "Wed", visitors: 150 }, { day: "Thu", visitors: 240 },
];
const STATES = ["Loading", "Empty", "There"] as const;

const Waiting = () => {
  const state = remember(() => mutableStateOf<(typeof STATES)[number]>("Loading"));
  SingleChoiceSegmentedButtonRow({ label: "State" }, () => {
    for (const each of STATES) key(each, () => SegmentedButton({
      selected: state.value === each, onClick: () => (state.value = each),
    }, () => Text(each)));
  });
  BarChart({
    title: "Visitors", height: 180, loading: state.value === "Loading",
    empty: "Nobody was here this week.",
    data: state.value === "There" ? WEEK : [],
    x: (row) => row.day,
    series: [{ name: "Visitors", value: (row) => row.visitors }],
  });
};
export default Waiting;
