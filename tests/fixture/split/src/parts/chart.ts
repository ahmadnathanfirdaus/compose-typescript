import { Text, lazyComposable } from "compose-typescript";

const Legend = lazyComposable(() => import("./legend.ts").then((m) => m.Legend));

const Chart = ({ label }: { label: string }) => {
  Text(`chart-of-${label}`, { as: "figure" });
  Legend("inner");
};
export default Chart;
