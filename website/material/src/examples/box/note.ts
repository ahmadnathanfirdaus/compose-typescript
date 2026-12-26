import { Modifier } from "compose-typescript";
import { Box, Colors, Shape, Typography } from "compose-typescript/material";

const Note = () => {
  Box(
    {
      as: "section",
      modifier: Modifier.padding(16)
        .background(Colors.actionHover)
        .borderRadius(Shape.borderRadius)
        .css({ "border-inline-start": `4px solid ${Colors.primary}` }),
    },
    () => {
      Typography("Bring the cable too", { variant: "subtitle1", as: "div" });
      Typography("Most lamps that do not light up have a broken cable.");
    },
  );
};
export default Note;
