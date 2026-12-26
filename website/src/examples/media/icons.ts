import { Arrangement, Icon, Modifier, Row } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

/** The "d" attributes of an SVG that is drawn with lines on a field of 24 by 24. */
const LEAF = ["M5 19C5 9 11 5 20 4c0 9-4 15-13 15", "M5 21c1-6 4-9 9-11"];

const Icons = () => {
  Row(
    {
      horizontalArrangement: Arrangement.spacedBy(20),
      verticalAlignment: "center",
    },
    () => {
      Icon(LEAF);
      Icon(LEAF, { size: 40, strokeWidth: 1 });
      // The color comes from the text around it. A description makes it more than
      // decoration.
      Icon(LEAF, {
        size: 40,
        contentDescription: "Vegetarian",
        modifier: Modifier.color(Colors.success),
      });
    },
  );
};
export default Icons;
