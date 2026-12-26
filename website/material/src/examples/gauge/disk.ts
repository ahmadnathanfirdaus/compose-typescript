import { Grid } from "compose-typescript";
import { Colors } from "compose-typescript/material";
import { Gauge } from "compose-typescript/material/charts";

const Disk = () => {
  Grid({ minColumnWidth: 200, gap: 16 }, () => {
    Gauge({
      title: "Photos", description: "More than half full", value: 72, max: 128,
      valueText: "72 GB",
    });
    Gauge({
      title: "Backup", description: "Nearly full", value: 61, max: 64,
      valueText: "61 GB", colors: { indicator: Colors.error },
    });
  });
};
export default Disk;
