import {
  Box, Column, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Colors, SwipeToDismissBox, Text } from "compose-typescript/ui";

const ALL = ["Water the fern", "Call the ferry office", "Buy rice"];

const Tasks = () => {
  const tasks = remember(() => mutableStateOf(ALL));
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      for (const task of tasks.value)
        key(task, () =>
          SwipeToDismissBox(
            {
              endToStart: {
                label: `Delete ${task}`,
                onDismiss: () =>
                  (tasks.value = tasks.value.filter((other) => other !== task)),
                background: () =>
                  Box(
                    {
                      modifier: Modifier.fillMaxSize()
                        .padding(16)
                        .background(Colors.error)
                        .color(Colors.onError)
                        .css({ "justify-items": "end" }),
                    },
                    () => Text("Delete"),
                  ),
              },
            },
            () =>
              Text(task, {
                as: "p",
                modifier: Modifier.padding(16).background(Colors.surfaceVariant),
              }),
          ),
        );
      if (tasks.value.length < ALL.length)
        Button({ variant: "text", onClick: () => (tasks.value = ALL) }, () =>
          Text("Bring them back"),
        );
    },
  );
};
export default Tasks;
