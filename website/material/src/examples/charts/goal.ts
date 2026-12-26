import { ComboChart } from "compose-typescript/material/charts";

const MONTHS = [
  { month: "Jan", sold: 124, goal: 140 }, { month: "Feb", sold: 151, goal: 150 },
  { month: "Mar", sold: 98, goal: 160 }, { month: "Apr", sold: 176, goal: 170 },
  { month: "May", sold: 210, goal: 180 }, { month: "Jun", sold: 184, goal: 190 },
];

const Goal = () => {
  ComboChart({
    title: "Bicycles sold", description: "Pieces per month, 2026",
    summary: "The goal was reached in February, April, and May.",
    data: MONTHS, x: (row) => row.month,
    series: [
      { name: "Sold", value: (row) => row.sold, kind: "bar" },
      { name: "Goal", value: (row) => row.goal, kind: "line" },
    ],
  });
};
export default Goal;
