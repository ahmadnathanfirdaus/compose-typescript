import {
  Arrangement, Column, Modifier, Row, UiState, key, mutableStateOf, remember,
  rememberCoroutineScope,
} from "compose-typescript";
import {
  Button, SkeletonText, Text, UiStateContent,
} from "compose-typescript/ui";

const Forecast = () => {
  const state = remember(() =>
    mutableStateOf<UiState<string[]>>(
      UiState.success(["Monday: rain", "Tuesday: dry"]),
    ),
  );
  const scope = rememberCoroutineScope();
  const load = (result: UiState<string[]>) =>
    scope.launch(async () => {
      state.value = UiState.loading;
      await new Promise((done) => setTimeout(done, 1200));
      state.value = result;
    });
  const succeed = () => load(UiState.success(["Monday: storm", "Tuesday: rain"]));

  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(12),
      horizontalAlignment: "stretch",
    },
    () => {
      Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
        Button({ variant: "outlined", onClick: succeed }, () => Text("Load"));
        Button(
          {
            variant: "outlined",
            onClick: () => load(UiState.error(new Error("offline"), succeed)),
          },
          () => Text("Load and fail"),
        );
        Button(
          { variant: "outlined", onClick: () => load(UiState.success([])) },
          () => Text("Load nothing"),
        );
      });
      UiStateContent(
        {
          state: state.value,
          loading: () => SkeletonText({ lines: 2 }),
          labels: {
            loading: "Loading the forecast",
            failed: "The forecast could not be loaded.",
            retry: "Try again",
            empty: "There is no forecast for this place.",
          },
        },
        (days) => {
          for (const day of days) key(day, () => Text(day, { as: "p" }));
        },
      );
    },
  );
};
export default Forecast;
