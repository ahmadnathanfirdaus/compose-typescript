import { Element, Modifier } from "compose-typescript";
import {
  BasicChart, ChartBars, ChartGrid, ChartLayer, ChartLines, rememberChartPlaces,
} from "compose-typescript/charts";
import { Colors } from "compose-typescript/ui";

const WEEK = [
  { day: "Mon", steps: 6200, goal: 7000 }, { day: "Tue", steps: 8100, goal: 7000 },
  { day: "Wed", steps: 4300, goal: 7000 }, { day: "Thu", steps: 9400, goal: 8000 },
  { day: "Fri", steps: 7600, goal: 8000 }, { day: "Sat", steps: 12_900, goal: 8000 },
];

const dashed = Modifier.css({ "stroke-dasharray": "2 5" });

/** A shape of your own, at a place of the data. */
const Medal = () => {
  const { positionOfX, positionOfY } = rememberChartPlaces();
  const best = WEEK.reduce((a, b) => (b.steps > a.steps ? b : a));
  const [cx, cy] = [positionOfX(best.day), 1 - positionOfY(best.steps)];
  ChartLayer({}, () => Element("circle", {
    attrs: { cx: `${cx * 100}%`, cy: `${cy * 100}%`, r: 9, fill: "#e0a100" },
  }));
};

const Own = () => {
  BasicChart({
    contentDescription: "Steps of a week", data: WEEK, x: (row) => row.day,
    series: [
      { name: "Steps", value: (row) => row.steps, kind: "bar" },
      { name: "Goal", value: (row) => row.goal, kind: "line" },
    ],
    seriesModifier: ({ id }) =>
      Modifier.color(id === "Goal" ? Colors.onSurface : Colors.primary),
    axisModifier: Modifier.css({ "font-size": "13px" }),
  }, () => {
    ChartGrid({});
    ChartBars({ radius: 6, maxSize: 36 });
    ChartLines({ curve: "step", modifier: dashed });
    Medal();
  });
};

export default Own;
