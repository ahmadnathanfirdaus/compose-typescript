import { Column } from "compose-typescript";
import { Text, Typography } from "compose-typescript/ui";
import { PieChart } from "compose-typescript/ui/charts";

const TOWNS = [
  { town: "Yogyakarta", members: 812 }, { town: "Bandung", members: 640 },
  { town: "Semarang", members: 402 }, { town: "Other", members: 190 },
];

const Members = () => {
  PieChart({
    title: "Members by town", valueLabels: true, innerRadius: 0.55,
    data: TOWNS, label: (row) => row.town, value: (row) => row.members,
    center: () => Column({ horizontalAlignment: "center" }, () => {
      Text("2,044", { style: Typography.headlineSmall });
      Text("members", { style: Typography.bodySmall });
    }),
  });
};
export default Members;
