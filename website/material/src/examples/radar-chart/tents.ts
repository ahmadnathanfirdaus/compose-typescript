import { RadarChart } from "compose-typescript/material/charts";

const QUALITIES = [
  { name: "Room", light: 5, family: 9 }, { name: "Rain", light: 7, family: 8 },
  { name: "Wind", light: 8, family: 5 }, { name: "Weight", light: 9, family: 3 },
  { name: "Easy to put up", light: 6, family: 7 },
];

const Tents = () => {
  RadarChart({
    title: "Two tents", description: "Points out of ten", max: 10,
    data: QUALITIES, label: (row) => row.name,
    series: [
      { name: "The light one", value: (row) => row.light },
      { name: "The family one", value: (row) => row.family },
    ],
  });
};
export default Tents;
