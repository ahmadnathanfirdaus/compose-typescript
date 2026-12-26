import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  ToggleButton, ToggleButtonGroup, Typography,
} from "compose-typescript/material";
import { BarChart } from "compose-typescript/material/charts";

const WEEK = [
  { day: "Mon", visitors: 120 }, { day: "Tue", visitors: 180 },
  { day: "Wed", visitors: 150 }, { day: "Thu", visitors: 240 },
];
const STATES = ["Loading", "Empty", "There"] as const;

const Waiting = () => {
  const state = remember(() => mutableStateOf<(typeof STATES)[number]>("Loading"));
  ToggleButtonGroup({
    contentDescription: "State", exclusive: true, required: true, size: "small",
    value: state.value, modifier: Modifier.margin({ bottom: 24 }),
    onValueChange: (next) => { state.value = next as (typeof STATES)[number]; },
  }, () => {
    for (const each of STATES) key(each, () =>
      ToggleButton({ value: each }, () => Typography(each)),
    );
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
