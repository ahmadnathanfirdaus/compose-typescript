import { BasicText, Modifier } from "compose-typescript";
import { BasicScatterChart } from "compose-typescript/charts";
import { Colors } from "compose-typescript/ui";

const ISLANDS = [
  { name: "Java", area: 128_297, people: 151.6 },
  { name: "Sumatra", area: 443_066, people: 58.6 },
  { name: "Sulawesi", area: 180_681, people: 19.9 },
  { name: "Borneo", area: 743_330, people: 23.7 },
  { name: "New Guinea", area: 785_753, people: 14.8 },
];

const Points = () => {
  BasicScatterChart({
    contentDescription: "Large islands by area and people",
    series: [{ name: "Islands", data: ISLANDS }],
    x: (row) => row.area, y: (row) => row.people, label: (row) => row.name,
    size: (row) => (row.people * 1_000_000) / row.area, maxPointRadius: 30,
    xAxis: { title: "Area in km²" }, yAxis: { title: "Millions of people" },
    seriesModifier: Modifier.color(Colors.primary),
    pointModifier: Modifier.css({ "fill-opacity": "0.6" }),
    axisModifier: Modifier.css({ "font-size": "13px" }),
    axisTitleModifier: Modifier.css({ "font-size": "13px", padding: "4px" }),
    tooltip: ({ items: [{ label, row }] }) => {
      const perKm = Math.round((row.people * 1_000_000) / row.area);
      Label(`${label}: ${perKm} people per km²`);
    },
  });
};

const Label = (text: string) => {
  const look = Modifier.padding(8).background(Colors.surface);
  BasicText(text, { modifier: look.color(Colors.onSurface) });
};

export default Points;
