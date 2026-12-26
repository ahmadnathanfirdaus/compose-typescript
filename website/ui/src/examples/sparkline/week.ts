import { Modifier } from "compose-typescript";
import { Table } from "compose-typescript/ui";
import { Sparkline } from "compose-typescript/ui/charts";

const PAGES = [
  { page: "Home", week: [120, 180, 150, 240, 210, 260, 310] },
  { page: "Prices", week: [90, 84, 86, 70, 72, 61, 58] },
  { page: "Contact", week: [22, 25, null, null, 30, 28, 27] },
];
const visitors = (week: (number | null)[]) => week.at(-1) ?? 0;

const Week = () => {
  Table({
    caption: "Visitors of the last week", rows: PAGES, rowKey: (row) => row.page,
    columns: [
      { header: "Page", cell: (row) => row.page },
      { header: "Trend", cell: (row) => Sparkline({
        data: row.week, lastPointRadius: 3, modifier: Modifier.width(120),
        contentDescription: `From ${row.week[0]} to ${visitors(row.week)}`,
      }) },
      { header: "Yesterday", align: "end", cell: (row) => visitors(row.week) },
    ],
  });
};
export default Week;
