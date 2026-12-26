import {
  Chip, Table, TableContainer,
} from "compose-typescript/material";

interface Repair {
  id: number;
  thing: string;
  by: string;
  minutes: number;
  works: boolean;
}
const REPAIRS: Repair[] = [
  { id: 1, thing: "Toaster", by: "Ines", minutes: 45, works: true },
  { id: 2, thing: "Radio", by: "Tom", minutes: 90, works: false },
  { id: 3, thing: "Desk lamp", by: "Ines", minutes: 15, works: true },
  { id: 4, thing: "Wall clock", by: "Mara", minutes: 60, works: true },
];
const all = REPAIRS.reduce((sum, repair) => sum + repair.minutes, 0);

const Columns = () => {
  TableContainer({ variant: "outlined", contentDescription: "Repairs" }, () => {
    Table({
      caption: "Repairs on the first Saturday",
      rows: REPAIRS,
      rowKey: (repair) => repair.id,
      initialSort: { column: "Thing", descending: false },
      columns: [
        {
          header: "Thing",
          cell: (repair) => repair.thing,
          sortBy: (repair) => repair.thing,
          footer: "Together",
        },
        {
          header: "By",
          cell: (repair) => repair.by,
          sortBy: (repair) => repair.by,
        },
        {
          header: "Minutes",
          align: "end",
          cell: (repair) => repair.minutes,
          sortBy: (repair) => repair.minutes,
          descendingFirst: true,
          footer: all,
        },
        {
          header: "State",
          cell: ({ works }) =>
            Chip({
              label: works ? "Works" : "Next time",
              size: "small",
              color: works ? "success" : "default",
              variant: "outlined",
            }),
        },
      ],
    });
  });
};
export default Columns;
