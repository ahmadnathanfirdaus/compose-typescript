import {
  CircularProgress, LinearProgress, Stack,
} from "compose-typescript/material";

const Unknown = () => {
  Stack({ spacing: 4 }, () => {
    Stack({ direction: "row", spacing: 4, alignItems: "center" }, () => {
      CircularProgress({ contentDescription: "Loading the dates" });
      CircularProgress({
        contentDescription: "Loading the places",
        color: "secondary",
        size: 28,
        enableTrackSlot: true,
      });
    });
    LinearProgress({ contentDescription: "Loading the list" });
  });
};
export default Unknown;
