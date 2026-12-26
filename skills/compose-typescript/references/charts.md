# Charts

The same charts with three looks. Data and options are the same.

| Import | Names |
|---|---|
| `compose-typescript/ui/charts` | `BarChart`, `LineChart`, `AreaChart`, `ComboChart`, `ScatterChart`, `PieChart`, `RadarChart`, `Gauge`, `Sparkline` |
| `compose-typescript/material/charts` | the same names |
| `compose-typescript/charts` | `BasicBarChart` and so on, without colors, for a look of your own |

Take the one that fits the design system of the project. No other library is needed.

| To show | Take |
|---|---|
| How much, side by side; long names with `orientation: "horizontal"` | `BarChart` |
| Change over time | `LineChart`, `AreaChart` |
| Bars with a goal as a line | `ComboChart`, with a `kind` in each series |
| Parts of a whole, up to about five | `PieChart`; `innerRadius: 0.6` makes a ring |
| Whether two numbers belong together | `ScatterChart` |
| A few things by several qualities | `RadarChart` |
| One value on a scale | `Gauge` |
| A trend next to a number | `Sparkline` |

```ts
import { Grid, Modifier } from "compose-typescript";
import { LineChart, PieChart } from "compose-typescript/ui/charts";

const DAYS = [
  { day: "2026-06-01", visitors: 310, sales: 21 },
  { day: "2026-06-02", visitors: 355, sales: 34 },
  { day: "2026-06-04", visitors: null, sales: 30 },
];
const TOWNS = [{ town: "Bandung", members: 640 }, { town: "Other", members: 190 }];

export const Figures = () => {
  Grid({ columns: { base: 1, lg: 2 }, gap: 16, modifier: Modifier.fillMaxWidth() }, () => {
    LineChart({
      title: "Visitors and sales", description: "Per day, June 2026", summary: "Both grew over the week.",
      height: 260, data: DAYS, x: (row) => row.day,
      yAxis: { format: { style: "decimal" } },
      series: [{ name: "Visitors", value: (row) => row.visitors }, { name: "Sales", value: (row) => row.sales }],
    });
    PieChart({ title: "Members by town", data: TOWNS, label: (row) => row.town, value: (row) => row.members, valueLabels: true });
  });
};
```

- `data` is a list of rows; `x`, `value`, and `label` are functions that read a row. `null` is a gap.
- Days are texts such as `"2026-06-01"`, and times `"2026-06-01T19:30"`. They get a time axis. Never a `Date`. In your own types that is `LocalDate` from `compose-typescript/date`, whose `formatDate(day, "en")` writes it.
- A `title` or a `contentDescription` is needed. `titleAs: "h2"` makes the title a heading. Write a `summary` too.
- The width is that of the parent, so put the chart into something with `fillMaxWidth()` and not into a box that shrinks. The height is `height`.
- Colors follow the theme and dark mode. Leave them alone; `palette` or `seriesColor` are for colors with a meaning.
- `stacked: true` or `"percent"`, `legend: "bottom"` or `"none"`, `references: [{ y: 150, label: "Goal" }]`, `loading`, `empty`, `onItemClick: ({ row, series }) => ...`.
- A legend comes by itself with two series, and hides them on a click. Do not build one.
- All options: `grep -E "^(LineChart|type (ChartSeries|ChartXAxis|ChartYAxis|ChartReferenceProps))\b" references/api/ui-charts.md references/api/charts.md`.
