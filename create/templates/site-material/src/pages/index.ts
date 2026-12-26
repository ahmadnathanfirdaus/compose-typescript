import { mutableStateOf, remember } from "compose-typescript";
import { Button, Typography } from "compose-typescript/material";

export const meta = { title: "Home", description: "The first page of a new website." };

const HomePage = () => {
  const count = remember(() => mutableStateOf(0));

  Typography("Your first page", { variant: "h4", as: "h1" });
  Typography("Change src/pages/index.ts and save it. The text changes, and the number below stays.", { color: "textSecondary" });
  Button({ variant: "contained", onClick: () => count.value++ }, () => Typography(`Pressed ${count.value} times`));
};
export default HomePage;
