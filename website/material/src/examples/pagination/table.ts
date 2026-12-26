import { mutableStateOf, remember, visuallyHidden } from "compose-typescript";
import {
  Paper, Table, TableContainer, TablePagination,
} from "compose-typescript/material";

const THINGS = ["Desk lamp", "Radio", "Toaster", "Wall clock", "Kettle"];
const HELPERS = ["Ana", "Budi", "Citra"];
const REPAIRS = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1, thing: THINGS[i % THINGS.length], helper: HELPERS[i % HELPERS.length],
}));

const OfTable = () => {
  const page = remember(() => mutableStateOf(1));
  const size = remember(() => mutableStateOf(5));
  const from = (page.value - 1) * size.value;
  Paper({ variant: "outlined" }, () => {
    TableContainer(() => Table({
      caption: "Repairs", size: "small", parts: { caption: visuallyHidden },
      rows: REPAIRS.slice(from, from + size.value), rowKey: (row) => row.id,
      columns: [
        { header: "Number", align: "right", width: 90, cell: (row) => row.id },
        { header: "Thing", cell: (row) => row.thing },
        { header: "Helper", cell: (row) => row.helper },
      ],
    }));
    TablePagination({
      as: "div", page: page.value, count: REPAIRS.length, rowsPerPage: size.value,
      rowsPerPageOptions: [5, 10, 25],
      onPageChange: (next) => { page.value = next; },
      onRowsPerPageChange: (next) => {
        size.value = next;
        page.value = 1;
      },
    });
  });
};
export default OfTable;
