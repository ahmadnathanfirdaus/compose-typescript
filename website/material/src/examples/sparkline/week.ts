import { Modifier, visuallyHidden } from "compose-typescript";
import { Table, TableContainer } from "compose-typescript/material";
import { Sparkline } from "compose-typescript/material/charts";

const PAGES = [
  { page: "Home", week: [120, 180, 150, 240, 210, 260, 310] },
  { page: "Prices", week: [90, 84, 86, 70, 72, 61, 58] },
  { page: "Contact", week: [22, 25, null, null, 30, 28, 27] },
];
const visitors = (week: (number | null)[]) => week.at(-1) ?? 0;

const Week = () => {
  TableContainer(() => Table({
    caption: "Visitors of the last week", rows: PAGES, rowKey: (row) => row.page,
    parts: { caption: visuallyHidden },
    columns: [
      { header: "Page", cell: (row) => row.page },
      { header: "Trend", cell: (row) => Sparkline({
        data: row.week, lastPointRadius: 3, modifier: Modifier.width(88),
        contentDescription: `From ${row.week[0]} to ${visitors(row.week)}`,
      }) },
      { header: "Yesterday", align: "right", cell: (row) => visitors(row.week) },
    ],
  }));
};
export default Week;
