import { mutableStateOf, remember } from "compose-typescript";
import { Button, Colors, Text, Typography } from "compose-typescript/ui";

export const meta = { title: "Home", description: "The first page of a new website." };

const HomePage = () => {
  const count = remember(() => mutableStateOf(0));

  Text("Your first page", { as: "h1", style: Typography.headline });
  Text("Change src/pages/index.ts and save it. The text changes, and the number below stays.", { as: "p", color: Colors.muted });
  Button({ onClick: () => count.value++ }, () => Text(`Pressed ${count.value} times`));
};
export default HomePage;
