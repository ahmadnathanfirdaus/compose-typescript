import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Table, TableContainer, Typography } from "compose-typescript/material";

const DATES = [
  { month: "January", free: 5 }, { month: "February", free: 0 },
  { month: "March", free: 7 }, { month: "April", free: 2 },
  { month: "May", free: 9 }, { month: "June", free: 4 },
  { month: "September", free: 11 }, { month: "October", free: 6 },
  { month: "November", free: 8 }, { month: "December", free: 3 },
];

const Choose = () => {
  const chosen = remember(() => mutableStateOf("March"));
  // The head stays while the rows scroll below it.
  TableContainer(
    { variant: "outlined", modifier: Modifier.heightIn({ max: 260 }) },
    () => {
      Table({
        caption: "Repair days in a year",
        stickyHeader: true,
        size: "small",
        rows: DATES,
        rowKey: (date) => date.month,
        isSelected: (date) => date.month === chosen.value,
        onRowClick: (date) => (chosen.value = date.month),
        columns: [
          { header: "Month", cell: (date) => date.month },
          { header: "Free places", align: "end", cell: (date) => date.free },
        ],
      });
    },
  );
  Typography(`You come in ${chosen.value}.`, {
    modifier: Modifier.padding({ top: 16 }).attr("role", "status"),
  });
};
export default Choose;
