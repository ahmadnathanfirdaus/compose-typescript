import { Column, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Pagination, Table } from "compose-typescript/ui";

const FERRIES = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  leaves: `${String(6 + (i % 12)).padStart(2, "0")}:00`,
  seats: 40 + ((i * 37) % 60),
}));
const PAGE_SIZE = 5;

const Ferries = () => {
  const page = remember(() => mutableStateOf(1));
  const rows = FERRIES.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE);
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      Table({
        caption: "Ferries this week",
        rows,
        rowKey: (ferry) => ferry.id,
        columns: [
          { header: "Ferry", cell: (ferry) => `No. ${ferry.id}` },
          { header: "Leaves", cell: (ferry) => ferry.leaves },
          { header: "Free seats", align: "end", cell: (ferry) => ferry.seats },
        ],
      });
      Pagination({
        page: page.value,
        pageSize: PAGE_SIZE,
        totalItems: FERRIES.length,
        onPageChange: (next) => (page.value = next),
        modifier: Modifier.padding({ top: 12 }),
        labels: {
          navigation: "Pages of the ferry table",
          first: "First page",
          previous: "Previous page",
          next: "Next page",
          last: "Last page",
          page: (n) => `Page ${n}`,
          position: (n, count) => `Page ${n} of ${count}`,
        },
      });
    },
  );
};
export default Ferries;
