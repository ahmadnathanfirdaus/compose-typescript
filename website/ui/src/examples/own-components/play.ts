import { Element, mutableStateOf, remember } from "compose-typescript";
import {
  Colors, Sizes, Text, Typography, raised, sunken,
} from "compose-typescript/ui";

/** A key of its own shape, with a counter that is sunken because it takes in. */
const Play = () => {
  const count = remember(() => mutableStateOf(0));
  Element(
    "button",
    {
      attrs: { type: "button" },
      on: { click: () => count.value++ },
      modifier: raised({ color: Colors.primary, height: Sizes.edgeLarge })
        .height(Sizes.large)
        .padding({ horizontal: 12 })
        .css({ display: "inline-flex", "align-items": "center", gap: "12px" }),
    },
    () => {
      Text("Play", { style: Typography.labelLarge });
      Text(count.value, {
        style: Typography.label,
        modifier: sunken().color(Colors.onSurface).padding({ horizontal: 10 }),
      });
    },
  );
};
export default Play;
