---
title: Charts
description: What all charts have in common: colors that can be told apart, a legend that hides series, loading, empty, and print. And bars with lines in one chart.
components: ComboChart
looks: chart, comboChart
---
All charts are in `compose-typescript/material/charts`. An app without a chart downloads nothing of them. This one has bars and a line, each as the `kind` of its series says.

::example charts/goal

| To show | Take |
|---|---|
| How much, side by side | [BarChart](/components/bar-chart) |
| How something changes | [LineChart, AreaChart](/components/line-chart) |
| Parts of a whole, up to about five | [PieChart](/components/pie-chart) |
| Whether two numbers belong together | [ScatterChart](/components/scatter-chart) |
| A few things by several qualities | [RadarChart](/components/radar-chart) |
| One value on a scale | [Gauge](/components/gauge) |
| A trend next to a number | [Sparkline](/components/sparkline) |

The data and most options are those of the charts without a look. [Charts](framework:/docs/charts) in the framework explains axes, days and times, gaps, and thousands of points. The [charts of Compose UI](ui:/components/charts) take the same ones, so changing the import changes the look.

## Colors

There are eight colors for series. The first one is `primary` of your theme, made darker on light pages and lighter on dark ones where that is needed to see it. The others keep away from it, whatever color you choose, and from the red and green that stand for bad and good.

- Two neighbors never have the same lightness, so people who are color blind can tell them apart too.
- After the eighth, the colors begin again, with a pattern or a dashed line. That is more than anybody can tell apart. Put the small ones together as "Other".
- `palette` takes other colors, on one chart or in the theme. `seriesColor` gives one series a color that means something.
- `chartColors` has the eight colors, for shapes of your own.

Bars and slices get patterns, and lines get dashes, for people who asked for more contrast, in contrast themes, and in print. `patterns: "always"` shows them to everybody.

## The legend

There is one as soon as there are two series. Its entries are buttons: press one, and its series is hidden while the axis fits the rest. Pointing at one lets the others step back.

`legend: "none"` leaves it out. With `isInteractive: false` the chart is only a picture, and the entries are plain text.

## Loading and nothing to show

::example charts/waiting

`loading` keeps the room of the chart, so nothing jumps when the data arrives. Data that is there already stays, a little paler. `empty` is a text or a composable of yours.

## Title and name

Every chart needs a name for people who cannot see it. That is the `title`, or `contentDescription` when the title stands somewhere else. `summary` says in a sentence what the chart shows. By default nothing lies behind a chart, so put it on a [Paper](/components/paper) or a [Card](/components/card).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Goes to the entries of the legend, then to the chart |
| Arrow keys | Go through the values, and up and down through the series |
| Home, End | Go to the first and the last value |
| Page Up, Page Down | Go in larger steps |
| Enter | The same as a click, when there is an `onItemClick` |
| Escape | Leaves the value |

## Do and do not

do: Say in the title or the description what people should see.
do: Give a series that is only there to compare with a quiet color.
not: Use two axes when two charts say the same. Where the lines meet means nothing then.
not: Color the bars of one series differently, unless the color means something.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere). What is said about `chart` counts for every kind.

::looks

## Options

::components
