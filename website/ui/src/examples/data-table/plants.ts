import { remember } from "compose-typescript";
import {
  DataTable, type DataColumn, type DataTableLabels,
} from "compose-typescript/ui";

interface Plant {
  id: number;
  name: string;
  light: "Shade" | "Sun";
  height: number;
}
const NAMES = [
  "Fern",
  "Basil",
  "Orchid",
  "Aloe",
  "Jasmine",
  "Mint",
  "Palm",
  "Moss",
  "Ginger",
  "Lily",
];
const PLANTS = Array.from({ length: 60 }, (_, i): Plant => ({
  id: i,
  name: `${NAMES[i % NAMES.length]} ${i + 1}`,
  light: i % 3 ? "Sun" : "Shade",
  height: 5 + ((i * 29) % 140),
}));

/** Only the words for the parts that this table uses. */
const labels: Partial<DataTableLabels> = {
  loading: "Loading",
  retry: "Try again",
  search: "Search plants",
  results: (n) => `${n} plants`,
  noMatches: "No plant fits this.",
  filters: "Filters",
  clearFilters: "Clear",
  minimum: "From",
  maximum: "To",
  any: "Any",
  yes: "Yes",
  no: "No",
  sortBy: "Sort by",
  ascending: (c) => `${c}, low to high`,
  descending: (c) => `${c}, high to low`,
  selectRow: (row) => `Select ${row}`,
  selectPage: "Select this page",
  selectAll: (n) => `Select all ${n}`,
  selected: (n) => `${n} selected`,
  clearSelection: "Clear selection",
  copy: "Copy",
  copied: "Copied",
};

const Plants = () => {
  const columns = remember((): DataColumn<Plant>[] => [
    { id: "name", header: "Plant", value: (p) => p.name },
    {
      id: "light",
      header: "Light",
      value: (p) => p.light,
      filter: {
        type: "choice",
        options: ["Shade", "Sun"].map((value) => ({ value, label: value })),
      },
    },
    {
      id: "height",
      header: "Height",
      align: "end",
      descendingFirst: true,
      value: (p) => p.height,
      cell: (p) => `${p.height} cm`,
      filter: { type: "range" },
    },
  ]);
  DataTable({
    caption: "Plants",
    hideCaption: true,
    rows: PLANTS,
    rowKey: (p) => p.id,
    columns,
    labels,
    searchable: true,
    selectable: true,
    maxHeight: 360,
    cardsBelow: 420,
  });
};
export default Plants;
