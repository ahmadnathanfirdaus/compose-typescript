---
title: Charts
description: Bars, lines, areas, pies, points, and more as SVG in the exported HTML, with the keyboard and a table for screen readers.
components: BasicBarChart, BasicLineChart, BasicAreaChart, BasicChart, BasicScatterChart, BasicPieChart, BasicRadarChart, BasicGauge, BasicSparkline, ChartGrid, ChartAxis, ChartBars, ChartLines, ChartAreas, ChartPoints, ChartCursor, ChartReference, ChartLayer, ChartSwatch, ChartAxisLine, ChartBarLabels, ChartPlaceholder
---
Charts are in `compose-typescript/charts`. They know about data, axes, the pointer, and screen readers, and have no look: colors, line widths, corners, and the box of the tooltip come from you, or from a design system. An app without a chart downloads nothing of them.

> With a look, and the same data and options, they are in Compose UI: [Charts](ui:/components/charts). Changing the import changes the look.

## Bars

::example charts/bars

`x` gives the category of a row, and every series the `value` of it. `stacked` puts the series on top of each other, and values below 0 go down from the line. With `orientation: "horizontal"` bars go from the start to the end, which leaves room for long names.

## Lines and areas

::example charts/lines

- A `value` of `null` is a gap. The line does not go through it.
- Days and times are texts such as `"2026-12-26"` and `"2026-12-26T19:30"`, and keep their real distance. So do numbers. Everything else is a category. `xAxis: { scale }` says it differently.
- For a moment, say first where: `localDateTimeAt(moment, "Asia/Jakarta")`. A chart does not know the time zone of the reader, or the exported HTML would say something else than the browser.
- `curve: "monotone"` is smooth, and never goes higher or lower than your values.
- `BasicAreaChart` takes the same options. `stacked: "percent"` shows shares.

Of thousands of points, only those are drawn that can be seen, with every peak. A line has 500 slices with the first, the lowest, the highest, and the last value of each.

## Parts of a whole, and one value

::example charts/round

`startAngle: -90, endAngle: 90` makes half a circle of a pie or a gauge. For more than about five parts, bars are easier to compare.

## Points and bubbles

::example charts/points

The pointer only has to be near a point. `size` makes bubbles: twice the number has twice the area. Every series can have a `symbol`, so people do not have to tell colors apart.

## Small ones

::example charts/small

A sparkline has no axes, so `contentDescription` has to say what it shows. A `BasicRadarChart` compares a few things by several qualities, all on the same scale.

## Put your look on it

Every part takes a `modifier`. The one of a series sets its color everywhere: its shapes, the legend, and the tooltip are drawn with it.

```ts
const COLORS = ["#2563b8", "#c2571a", "#1f8a5b"];

export const BarChart = <T>(p: BasicBarChartProps<T>) => BasicBarChart({
  barRadius: 4, maxBarSize: 32,
  seriesModifier: ({ index }) => Modifier.color(COLORS[index % COLORS.length]),
  barModifier: ({ isFaded }) => (isFaded ? Modifier.css({ opacity: "0.3" }) : undefined),
  axisModifier: Modifier.css({ "font-size": "12px" }),
  tooltip: ({ label, items, modifierOf }) => {
    BasicText(label);
    for (const { series, valueText } of items) key(series.id, () => {
      ChartSwatch({ modifier: modifierOf(series) });
      BasicText(`${series.name} ${valueText}`);
    });
  },
  ...p,
});
```

- A modifier can be a function. It is told what `isActive` and what `isFaded`. `highlight` says what stays as it is: a series, a category, or one item.
- Set the size of the text of the axes with `axisModifier`, because that decides how many labels fit.
- `legendItem` and `tooltip` draw what is inside of a button of the legend, and of the box next to the pointer. The box stays inside of the chart by itself.
- `references` are lines and areas to compare with, such as a goal.
- `barLabel` writes numbers on bars, and leaves out those that have no room.
- `axisLineModifier` and `tickSize` draw the lines of the axes.
- `patterns: "contrast"` adds patterns and dashes for people who asked for more contrast, in contrast themes, and in print. `"always"` shows them to everybody.
- `placeholder` and `empty` stand in the place of the shapes. The chart keeps its height.

For a design system of your own, `ChartWithoutLook<BasicBarChartProps<T>>` is what is left of the options once the look is taken care of.

## A chart of your own

::example charts/own

`BasicChart` mixes bars, lines, and areas, and a series with `axis: "end"` has an axis of its own on the other side. With content, it draws only the parts in it. `rememberChartPlaces()` turns values into places from 0 to 1, and a `ChartLayer` is an SVG over the whole plot.

For drawings that are something else, there are `linearScale`, `logScale`, `timeScale`, `bandScale`, `stackValues`, `linePath`, `areaPath`, and `arcPath`.

## Highlight and hide

The buttons of the legend hide a series, and the axis fits the rest. To do it from your code, or to move two charts together, keep the state yourself:

```ts
const Sales = (data: { month: string; sold: number; returned: number }[]) => {
  const state = rememberChartState({ initiallyHidden: ["Returned"] });
  BasicLineChart({
    state, data, contentDescription: "Sales", x: (row) => row.month,
    series: [{ name: "Sold", value: (row) => row.sold }, { name: "Returned", value: (row) => row.returned }],
    onItemClick: ({ row, series }) => console.log(row.month, series.id),
  });
};
```

`state.active` says what is highlighted, and `state.highlight()` changes it. What is hidden is still hidden after a reload.

## In every width, without a script

The server does not know how wide a chart will be, so it does not decide it. Places are percentages, lines are stretched with the plot while their stroke keeps its width, and labels are text of the page. Container queries leave out labels where they would touch, or write them at an angle. So the exported HTML is right before any JavaScript, and in print.

The server guesses how wide a text is, and guesses a little too much. In a very wide font two labels can still touch. `whenNarrow` and `tickCount` of an axis help then.

## For everybody

- There is one stop for Tab. The arrow keys go through values and series, Home and End to the ends, Page Up and Page Down in larger steps, Enter does what a click does, and Escape leaves.
- What is read aloud is made of your names and numbers. `texts.item` says it in your words, and `summary` says what the chart shows as a whole. Write one.
- The values are also a table for screen readers. `table: "visible"` shows it to everybody. More than 100 rows are shortened, with the highest and lowest values in it. Say so with `texts.shortened`.
- In pages from right to left, a chart is mirrored. `Modifier.attr("dir", "ltr")` keeps it as it is.
- When the data changes, shapes move to their new place, together with the labels and lines of the axes, and bars that are gone shrink. They do not on the first page view, for people who asked for less motion, or with `animationSpec: null`.

## Options

::components
