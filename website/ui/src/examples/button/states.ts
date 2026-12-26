import { Arrangement, Row, mutableStateOf, remember } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const States = () => {
  const isLoading = remember(() => mutableStateOf(true));
  Row(
    {
      wrap: true,
      horizontalArrangement: Arrangement.spacedBy(12),
      verticalAlignment: "center",
    },
    () => {
      Button({ size: "small", onClick: () => {} }, () => Text("Small"));
      Button({ onClick: () => {} }, () => Text("Medium"));
      Button({ size: "large", onClick: () => {} }, () => Text("Large"));
      Button({ enabled: false }, () => Text("Switched off"));
      Button({ loading: isLoading.value, loadingLabel: "Saving" }, () =>
        Text("Loading"),
      );
      Button(
        { variant: "text", onClick: () => (isLoading.value = !isLoading.value) },
        () => Text(isLoading.value ? "Finish loading" : "Load again"),
      );
    },
  );
};
export default States;
