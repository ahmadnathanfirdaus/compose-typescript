import { Column } from "compose-typescript";
import { Typography } from "compose-typescript/material";
import { PieChart } from "compose-typescript/material/charts";

const TOWNS = [
  { town: "Yogyakarta", members: 812 }, { town: "Bandung", members: 640 },
  { town: "Semarang", members: 402 }, { town: "Other", members: 190 },
];

const Members = () => {
  PieChart({
    title: "Members by town", valueLabels: true, innerRadius: 0.55,
    data: TOWNS, label: (row) => row.town, value: (row) => row.members,
    center: () => Column({ horizontalAlignment: "center" }, () => {
      Typography("2,044", { variant: "h5", as: "span" });
      Typography("members", { variant: "caption" });
    }),
  });
};
export default Members;
