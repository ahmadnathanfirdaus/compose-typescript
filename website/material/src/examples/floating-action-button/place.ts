import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Fab, Paper, Stack, SvgIcon, Typography } from "compose-typescript/material";

const PLUS = "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z";

const Place = () => {
  const things = remember(() => mutableStateOf(["Lamp", "Radio"]));
  // Its place is the corner of this sheet. On a page it is "fixed".
  Paper(
    {
      variant: "outlined",
      modifier: Modifier.position("relative").heightIn({ min: 220 }).padding(16),
    },
    () => {
      Stack({ spacing: 1, modifier: Modifier.padding({ bottom: 72 }) }, () => {
        things.value.forEach((thing, i) => key(i, () => Typography(thing)));
      });
      Fab(
        {
          color: "primary",
          contentDescription: "Add a thing",
          onClick: () => (things.value = [...things.value, "Another thing"]),
          modifier: Modifier.position("absolute").css({
            "inset-inline-end": "16px",
            bottom: "16px",
          }),
        },
        () => SvgIcon(PLUS),
      );
    },
  );
};
export default Place;
