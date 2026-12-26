import {
  BasicTable, Modifier, mutableStateOf, remember, type TableSort,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const PEAKS = [
  { name: "Kerinci", height: 3805 },
  { name: "Rinjani", height: 3726 },
  { name: "Semeru", height: 3676 },
];

const PeakTable = () => {
  const sort = remember(() => mutableStateOf<TableSort | null>(null));
  const by = sort.value;
  const rows = [...PEAKS].sort((a, b) => {
    const isByHeight = by?.column === "Height (m)";
    const order = isByHeight ? a.height - b.height : a.name.localeCompare(b.name);
    return by?.descending ? -order : order;
  });
  BasicTable({
    caption: "Volcanoes", rows, rowKey: (p) => p.name,
    sort: sort.value, onSortChange: (next) => (sort.value = next),
    cellModifier: Modifier.padding(10).border(1, Colors.outline),
    headerModifier: Modifier.padding(10).background(Colors.surfaceVariant),
    columns: [
      { header: "Name", sortable: true, cell: (p) => p.name },
      { header: "Height (m)", sortable: true, cell: (p) => String(p.height) },
    ],
  });
};

export default PeakTable;
