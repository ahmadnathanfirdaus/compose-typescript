import { lazyComposable } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Legend = lazyComposable(() => import("./legend.ts").then((m) => m.Legend));

const Chart = ({ label }: { label: string }) => {
  Text(`chart-of-${label}`, { as: "figure" });
  Legend("inner");
};
export default Chart;
