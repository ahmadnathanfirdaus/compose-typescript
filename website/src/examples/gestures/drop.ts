import {
  Arrangement, Column, DropTargetState, Modifier, Row, dragAndDropSource,
  dragAndDropTarget, dragKind, key, mutableStateOf, remember,
  type DragAnnouncements,
} from "compose-typescript";
import { Colors, Shapes, Text } from "compose-typescript/ui";

const Fruit = dragKind<string>("fruit");
const announcements: DragAnnouncements = {
  instructions:
    "Space picks up and drops, arrow keys choose a place, Escape cancels",
  pickedUp: (label, places) => `Picked up ${label}. ${places} places to drop it.`,
  over: (label, place) => `${label} above ${place}`,
  dropped: (label, place) => `${label} dropped in ${place}`,
  cancelled: (label) => `${label} is back in its place`,
};

const Basket = () => {
  const target = remember(() => new DropTargetState());
  const content = remember(() => mutableStateOf<string[]>([]));
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(16),
      horizontalAlignment: "stretch",
    },
    () => {
      Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
        for (const name of ["Mango", "Papaya", "Banana"])
          key(name, () =>
            Text(name, {
              modifier: Modifier.padding({ horizontal: 16, vertical: 12 })
                .background(Colors.primaryContainer)
                .borderRadius(Shapes.small)
                .semantics({ role: "button", label: name })
                .then(
                  dragAndDropSource({
                    kind: Fruit,
                    data: name,
                    label: name,
                    announcements,
                  }),
                ),
            }),
          );
      });
      Text(
        content.value.length
          ? `In the basket: ${content.value.join(", ")}`
          : "Drop fruit here",
        {
          as: "p",
          modifier: Modifier.padding(24)
            .borderRadius(Shapes.medium)
            .border(
              2,
              target.isPossible ? Colors.primary : Colors.outline,
              "dashed",
            )
            .then(
              dragAndDropTarget({
                accepts: Fruit,
                label: "Basket",
                state: target,
                onDrop: (name) => void (content.value = [...content.value, name]),
              }),
            ),
        },
      );
    },
  );
};
export default Basket;
