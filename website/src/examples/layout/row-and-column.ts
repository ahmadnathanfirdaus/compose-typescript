import {
  Alignment, Arrangement, Column, Modifier, Row, Spacer,
} from "compose-typescript";
import { Colors, HorizontalDivider, Text } from "compose-typescript/ui";

const Line = (name: string, price: string) => {
  Row(
    {
      modifier: Modifier.fillMaxWidth(),
      horizontalArrangement: Arrangement.SpaceBetween,
      verticalAlignment: Alignment.CenterVertically,
    },
    () => {
      Text(name);
      Text(price, { color: Colors.muted });
    },
  );
};

const Receipt = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 320 }),
      horizontalAlignment: Alignment.Stretch,
      verticalArrangement: Arrangement.spacedBy(10),
    },
    () => {
      Line("Two coffees", "44.000");
      Line("Banana bread", "28.000");
      HorizontalDivider();
      Row(() => {
        Text("Total", { fontWeight: 700 });
        Spacer({ modifier: Modifier.weight(1) });
        Text("72.000", { fontWeight: 700 });
      });
    },
  );
};
export default Receipt;
