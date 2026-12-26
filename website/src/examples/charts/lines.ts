import { Modifier } from "compose-typescript";
import { BasicLineChart } from "compose-typescript/charts";
import { fromEpochDay, toEpochDay } from "compose-typescript/date";
import { Colors } from "compose-typescript/ui";

/** The station was switched off for a week. */
const isOff = (i: number) => i > 40 && i < 48;
const DAYS = Array.from({ length: 120 }, (_, i) => ({
  day: fromEpochDay(toEpochDay("2026-01-01") + i),
  degrees: isOff(i) ? null : Math.round(80 + i + 30 * Math.sin(i / 5)) / 10,
}));

const Lines = () => {
  BasicLineChart({
    contentDescription: "Temperature at the station",
    summary: "It rises from 8 to 20 degrees between January and April.",
    data: DAYS,
    x: (row) => row.day,
    series: [{ name: "Temperature", value: (row) => row.degrees }],
    yAxis: { title: "°C" },
    curve: "monotone",
    references: [{ y: [18, 24], label: "Comfortable" }],
    seriesModifier: Modifier.color(Colors.primary),
    lineModifier: Modifier.css({ "stroke-width": "2" }),
    axisModifier: Modifier.css({ "font-size": "13px" }),
    referenceLabelModifier: Modifier.css({ "font-size": "13px", padding: "6px" }),
    tooltipModifier: Modifier.padding(10).borderRadius(8)
      .background(Colors.surface).color(Colors.onSurface).border(1, Colors.outline),
  });
};

export default Lines;
