import { BasicText, Modifier, Row } from "compose-typescript";
import {
  BasicGauge, BasicPieChart, type ChartSeriesInfo,
} from "compose-typescript/charts";
import { Colors } from "compose-typescript/ui";

const FILES = [
  { kind: "Photos", size: 48 },
  { kind: "Videos", size: 31 },
  { kind: "Music", size: 9 },
];
const strength = ({ index }: ChartSeriesInfo) =>
  Modifier.color(Colors.primary).css({ opacity: String(1 - index * 0.3) });
const row = Modifier.fillMaxWidth().css({ "flex-wrap": "wrap", gap: "24px" });
const inRow = Modifier.css({ flex: "1 1 14rem" });

const Round = () => {
  Row({ modifier: row }, () => {
    BasicPieChart({
      contentDescription: "Files by kind", modifier: inRow, height: 180,
      data: FILES, label: (row) => row.kind, value: (row) => row.size,
      format: { style: "unit", unit: "gigabyte" },
      innerRadius: 0.65, padAngle: 2, cornerRadius: 0.04,
      seriesModifier: strength,
      center: () => BasicText("88 GB"),
    });
    BasicGauge({
      contentDescription: "Storage in use", modifier: inRow, height: 180,
      value: 88, max: 128, valueText: "88 of 128 gigabytes",
      cornerRadius: 0.1, valueModifier: Modifier.color(Colors.primary),
      center: () => BasicText("69 %"),
    });
  });
};

export default Round;
