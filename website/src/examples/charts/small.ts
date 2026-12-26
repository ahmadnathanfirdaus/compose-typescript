import { BasicText, Column, Modifier, Row, key } from "compose-typescript";
import { BasicSparkline } from "compose-typescript/charts";
import { Colors } from "compose-typescript/ui";

const SHOPS = [
  { name: "Bandung", sold: [12, 14, 9, 17, 21, 18, 26] },
  { name: "Malang", sold: [30, 28, 24, 25, 19, 17, 12] },
];

const Small = () => {
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "12px" }) }, () => {
    for (const { name, sold } of SHOPS) key(name, () => {
      Row({ modifier: Modifier.fillMaxWidth().css({ gap: "16px" }) }, () => {
        BasicText(name, { modifier: Modifier.width(90) });
        BasicSparkline({
          contentDescription: `Sales in ${name}, from ${sold[0]} to ${sold.at(-1)}`,
          data: sold, kind: "area", lastPointRadius: 3,
          modifier: Modifier.width(160).color(Colors.primary),
        });
      });
    });
  });
};

export default Small;
