import { Box, Modifier } from "compose-typescript";
import { Carousel, Shapes, Text } from "compose-typescript/ui";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const Week = () => {
  Carousel(
    {
      label: "Days of the week",
      items: DAYS,
      itemKey: (day) => day,
      itemWidth: 200,
      gap: 12,
      previousLabel: "Previous days",
      nextLabel: "Next days",
      indicatorLabel: (position, count) => `Day ${position} of ${count}`,
    },
    (day) => {
      Box(
        {
          modifier: Modifier.fillMaxWidth()
            .height(120)
            .padding(16)
            .borderRadius(Shapes.medium)
            .color("#fff")
            .background(`oklch(0.45 0.08 ${DAYS.indexOf(day) * 40})`),
        },
        () => Text(day, { fontWeight: 600 }),
      );
    },
  );
};
export default Week;
