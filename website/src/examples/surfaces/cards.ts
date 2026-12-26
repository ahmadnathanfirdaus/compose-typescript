import {
  Arrangement, Grid, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { Card, Colors, Surface, Text, Typography } from "compose-typescript/ui";

const Cards = () => {
  const presses = remember(() => mutableStateOf(0));
  Grid({ columns: { base: 1, sm: 2 }, gap: 12 }, () => {
    Card({ as: "article", verticalArrangement: Arrangement.spacedBy(6) }, () => {
      Text("Filled", { style: Typography.titleSmall });
      Text("The default. Its color sets it apart from the page.");
    });
    Card(
      {
        variant: "outlined",
        verticalArrangement: Arrangement.spacedBy(6),
        onClick: () => presses.value++,
      },
      () => {
        Text("Outlined, and one large button", { style: Typography.titleSmall });
        Text(`Pressed ${presses.value} times`);
      },
    );
    Card(
      {
        variant: "elevated",
        verticalArrangement: Arrangement.spacedBy(6),
        href: "/components/text",
      },
      () => {
        Text("Elevated, and a link", { style: Typography.titleSmall });
        Text("Goes to the page about text.");
      },
    );
    Surface(
      { color: Colors.primaryContainer, shape: 24, modifier: Modifier.padding(16) },
      () =>
        Text(
          "The plane under all of them. The color of its text follows from its own.",
        ),
    );
  });
};
export default Cards;
