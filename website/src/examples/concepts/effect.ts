import {
  Column, LaunchedEffect, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

const Countdown = () => {
  const round = remember(() => mutableStateOf(1));
  const seconds = remember(() => mutableStateOf(10));

  // Another round is another key: the running countdown is cancelled and a new one
  // starts.
  LaunchedEffect(round.value, async ({ signal }) => {
    for (seconds.value = 10; seconds.value > 0; seconds.value--) {
      await pause(1000);
      if (signal.aborted) return;
    }
  });

  Column(() => {
    Text(seconds.value ? `${seconds.value} seconds left` : "Time is up");
    Button({ variant: "text", onClick: () => round.value++ }, () =>
      Text("Start again"),
    );
  });
};
export default Countdown;
