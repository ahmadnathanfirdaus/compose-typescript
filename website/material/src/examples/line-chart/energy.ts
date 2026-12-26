import { AreaChart } from "compose-typescript/material/charts";

const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  time: `2026-06-01T${String(hour).padStart(2, "0")}:00`,
  sun: Math.max(0, Math.round(60 * Math.sin(((hour - 6) / 12) * Math.PI))),
  wind: Math.round(28 + 9 * Math.sin(hour / 3)),
}));

const Energy = () => {
  AreaChart({
    title: "Power of the village", stacked: true,
    data: HOURS, x: (row) => row.time, yAxis: { title: "Kilowatts" },
    series: [
      { name: "Wind", value: (row) => row.wind },
      { name: "Sun", value: (row) => row.sun },
    ],
  });
};
export default Energy;
