import {
  Alignment, Box, Icon, Modifier, ReorderableColumn, Row, moveItem,
  mutableStateOf, remember, type ReorderLabels,
} from "compose-typescript";
import { Colors, Shapes, Text } from "compose-typescript/ui";

const GRIP = [
  "M9 6h.01",
  "M15 6h.01",
  "M9 12h.01",
  "M15 12h.01",
  "M9 18h.01",
  "M15 18h.01",
];
const labels: ReorderLabels<string> = {
  instructions:
    "Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel",
  pickedUp: (stop, at, count) => `Picked up ${stop}, ${at} of ${count}`,
  moved: (stop, at, count) => `${stop}, ${at} of ${count}`,
  dropped: (stop, at) => `${stop} dropped at ${at}`,
  cancelled: (stop) => `${stop} is back in its place`,
};

const Route = () => {
  const stops = remember(() =>
    mutableStateOf(["Harbor", "Old market", "Museum", "Garden"]),
  );
  ReorderableColumn(
    {
      label: "Stops",
      items: stops.value,
      itemKey: (stop) => stop,
      labels,
      gap: 8,
      dragFrom: "handle",
      onMove: (from, to) => (stops.value = moveItem(stops.value, from, to)),
    },
    (stop, scope) => {
      Row(
        {
          verticalAlignment: "center",
          modifier: Modifier.fillMaxWidth()
            .padding(8)
            .borderRadius(Shapes.small)
            .background(
              scope.isDragging ? Colors.primaryContainer : Colors.surfaceVariant,
            ),
        },
        () => {
          Box(
            {
              contentAlignment: Alignment.Center,
              modifier: scope.dragHandle(`Move ${stop}`),
            },
            () => Icon(GRIP, { strokeWidth: 3 }),
          );
          Text(stop);
        },
      );
    },
  );
};
export default Route;
