import { mutableStateOf, remember } from "compose-typescript";
import {
  Button, CircularProgress, LinearProgress, Stack, Typography,
} from "compose-typescript/material";

const ALL = 8;

const Known = () => {
  const fixed = remember(() => mutableStateOf(3));
  const value = fixed.value;
  const valueText = `${value} of ${ALL} things`;
  Stack({ spacing: 3 }, () => {
    Stack({ direction: "row", spacing: 3, alignItems: "center", wrap: true }, () => {
      CircularProgress({
        contentDescription: "Fixed",
        value,
        max: ALL,
        valueText,
        size: 56,
        enableTrackSlot: true,
      });
      Typography(valueText);
      Button({ onClick: () => (fixed.value = value < ALL ? value + 1 : 0) }, () =>
        Typography(value < ALL ? "One more" : "Again"),
      );
    });
    LinearProgress({
      contentDescription: "Fixed",
      value,
      max: ALL,
      valueText,
      color: "success",
    });
    // The dots run for what is still on its way.
    LinearProgress({ contentDescription: "The film", value: 30, valueBuffer: 55 });
  });
};
export default Known;
