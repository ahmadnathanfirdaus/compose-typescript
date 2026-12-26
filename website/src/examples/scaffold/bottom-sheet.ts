import {
  Column, Modifier, SheetState, key, remember, rememberCoroutineScope,
} from "compose-typescript";
import {
  BottomSheetScaffold, Button, Colors, Text,
} from "compose-typescript/ui";

const STOPS = [
  "Harbor",
  "Old market",
  "Museum",
  "Botanical garden",
  "Hill station",
];

const MapWithStops = () => {
  const sheet = remember(() => new SheetState());
  const scope = rememberCoroutineScope();
  BottomSheetScaffold(
    {
      state: sheet,
      sheetLabel: "Stops",
      dragHandleLabel: "Show more or fewer stops",
      sheetPeekHeight: 96,
      modifier: Modifier.height(340).background(Colors.surfaceVariant),
      sheetContent: () =>
        Column(
          {
            modifier: Modifier.fillMaxWidth().padding({
              horizontal: 20,
              bottom: 16,
            }),
          },
          () => {
            for (const stop of STOPS)
              key(stop, () =>
                Text(stop, { modifier: Modifier.padding({ vertical: 8 }) }),
              );
          },
        ),
    },
    () => {
      Column({ modifier: Modifier.padding(16) }, () => {
        Text("Picture a map here.");
        Button(
          {
            variant: "outlined",
            onClick: () => scope.launch(() => sheet.expand()),
          },
          () => Text("Show all stops"),
        );
      });
    },
  );
};
export default MapWithStops;
