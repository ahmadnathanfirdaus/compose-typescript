import { BarChart } from "compose-typescript/material/charts";

const QUARTERS = [
  { name: "Spring", books: 340, games: 120 },
  { name: "Summer", books: 410, games: 260 },
  { name: "Autumn", books: 380, games: 390 },
  { name: "Winter", books: 520, games: 450 },
];

const Sales = () => {
  BarChart({
    title: "Books and games", description: "Sold in 2026",
    data: QUARTERS, x: (row) => row.name,
    series: [
      { name: "Books", value: (row) => row.books },
      { name: "Games", value: (row) => row.games },
    ],
    references: [{ y: 400, label: "Goal" }],
  });
};
export default Sales;
