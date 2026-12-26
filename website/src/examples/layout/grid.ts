import { Grid, Modifier, key } from "compose-typescript";
import { Colors, Shapes, Text } from "compose-typescript/ui";

const ROOMS = ["Kitchen", "Garden", "Library", "Workshop", "Attic", "Cellar"];

const Rooms = () => {
  // As many columns as fit, each at least 140px wide. No code runs when the window
  // changes
  // size.
  Grid({ minColumnWidth: 140, gap: 12 }, () => {
    for (const room of ROOMS) {
      key(room, () =>
        Text(room, {
          modifier: Modifier.padding(20)
            .background(Colors.surfaceVariant)
            .borderRadius(Shapes.small),
        }),
      );
    }
  });
};
export default Rooms;
