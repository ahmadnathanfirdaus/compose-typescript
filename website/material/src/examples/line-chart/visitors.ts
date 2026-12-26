import { fromEpochDay, toEpochDay } from "compose-typescript/date";
import { LineChart } from "compose-typescript/material/charts";

/** The counter was broken for a week. */
const isBroken = (i: number) => i > 40 && i < 48;
const DAYS = Array.from({ length: 90 }, (_, i) => ({
  day: fromEpochDay(toEpochDay("2026-04-01") + i),
  museum: isBroken(i) ? null : Math.round(320 + 2 * i + 90 * Math.sin(i / 6)),
  garden: Math.round(150 + 60 * Math.cos(i / 9)),
}));

const Visitors = () => {
  LineChart({
    title: "Visitors", description: "Per day, from April to June 2026",
    data: DAYS, x: (row) => row.day,
    series: [
      { name: "Museum", value: (row) => row.museum },
      { name: "Garden", value: (row) => row.garden },
    ],
    references: [{ x: ["2026-06-06", "2026-06-14"], label: "Festival" }],
  });
};
export default Visitors;
