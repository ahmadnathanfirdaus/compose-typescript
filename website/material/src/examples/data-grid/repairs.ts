import {
  remember, rememberDataTableState, type DataColumn,
} from "compose-typescript";
import { DataGrid } from "compose-typescript/material";

interface Repair {
  id: number;
  thing: string;
  helper: string;
  isDone: boolean;
  minutes: number;
}
const THINGS = ["Desk lamp", "Radio", "Toaster", "Wall clock", "Kettle", "Mixer"];
const HELPERS = ["Ana", "Budi", "Citra", "Dewi"];
const REPAIRS = Array.from({ length: 86 }, (_, i): Repair => ({
  id: i + 1, thing: THINGS[i % 6], helper: HELPERS[(i * 7) % 4],
  isDone: i % 3 > 0, minutes: 10 + ((i * 17) % 75),
}));
const choices = HELPERS.map((value) => ({ value, label: value }));

const Repairs = () => {
  const state = rememberDataTableState({ initialPageSize: 5 });
  const columns = remember((): DataColumn<Repair>[] => [
    { id: "id", header: "No.", width: 80, align: "end", value: (row) => row.id },
    {
      id: "thing", header: "Thing", value: (row) => row.thing,
      filter: { type: "text" },
    },
    {
      id: "helper", header: "Helper", value: (row) => row.helper, groupable: true,
      filter: { type: "choice", options: choices },
    },
    {
      id: "done", header: "Works again", value: (row) => row.isDone,
      cell: (row) => (row.isDone ? "Yes" : "Not yet"), filter: { type: "boolean" },
    },
    {
      id: "minutes", header: "Time", width: 110, align: "end",
      descendingFirst: true, value: (row) => row.minutes,
      cell: (row) => `${row.minutes} min`,
      filter: { type: "range" },
    },
  ]);
  DataGrid({
    caption: "Repairs", showCaption: true, rows: REPAIRS, rowKey: (row) => row.id,
    columns, state, selectable: true, showToolbar: true, exportFileName: "repairs",
    pagination: { pageSizes: [5, 10, 25] },
  });
};
export default Repairs;
