import {
  Arrangement, BasicButton, BasicDataTable, BasicText, BasicTextField, Modifier,
  Row, rememberDataTableState, type DataColumn, type DataTableLabels,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

interface Order { id: number; customer: string; status: string; total: number }
const CUSTOMERS = ["Ana", "Bo", "Chika", "Dewi", "Emre", "Fatima", "Goran", "Hana"];
const ORDERS = CUSTOMERS.map((customer, i): Order => ({
  id: i, customer, status: i % 3 ? "Paid" : "Open", total: (i * 37) % 100 + 12,
}));
const COLUMNS: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", value: (o) => o.customer },
  { id: "status", header: "Status", value: (o) => o.status },
  {
    id: "total", header: "Total", value: (o) => o.total, align: "end",
    descendingFirst: true, cell: (o) => `$${o.total}`,
    footer: (rows) => `$${rows.reduce((sum, o) => sum + o.total, 0)}`,
  },
];
const labels: Partial<DataTableLabels> = {
  results: (count) => `${count} orders`, noMatches: "Nothing found",
  selectRow: (name) => `Select the order of ${name}`, selectPage: "Select all",
  selected: (count) => `${count} selected`,
};
const ARROWS = { ascending: "↑", descending: "↓" };
const line = Modifier.css({
  "border-top": "1px solid", "border-color": Colors.outline,
});

const Orders = () => {
  const state = rememberDataTableState();
  BasicDataTable({
    caption: "Orders", columns: COLUMNS, rows: ORDERS, rowKey: (o) => o.id,
    state, labels, selectable: true, modifier: Modifier.css({ gap: "8px" }),
    contentModifier: Modifier.padding({ horizontal: 12, vertical: 8 }),
    cellModifier: line,
    rowModifier: (_order, { isSelected }) =>
      Modifier.background(isSelected ? Colors.selected : Colors.surface),
    toolbar: () => BasicTextField({
      label: "Search orders", placeholder: "Search", value: state.search,
      onValueChange: (text) => state.setSearch(text),
    }),
    selectionBar: ({ count, clear }) =>
      Row({ horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        BasicText(`${count} selected`);
        BasicButton({ onClick: clear }, () => BasicText("Clear"));
      }),
    headerContent: ({ name, sorted }) => {
      name();
      BasicText(sorted ? ` ${ARROWS[sorted]}` : " ↕");
    },
  });
};
export default Orders;
