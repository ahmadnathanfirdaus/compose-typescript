import { Alignment, Arrangement, Column, Form, Modifier, Row, key, keepFocusInside } from "compose-typescript";
import { Button, Checkbox, Colors, Text, TextField, Typography, UiStateContent } from "compose-typescript/ui";
import { countOpen, type Task } from "../../domain/task.ts";
import type { TasksViewModel } from "./tasks-view-model.ts";

const NewTask = (vm: TasksViewModel) => {
  Form({ label: "New task", onSubmit: vm.add, modifier: Modifier.fillMaxWidth() }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Bottom }, () => {
      TextField({ label: "New task", value: vm.draft.value, onValueChange: (text) => (vm.draft.value = text), modifier: Modifier.weight(1) });
      Button({ type: "submit" }, () => Text("Add"));
    });
  });
};

const TaskRow = (task: Task, vm: TasksViewModel) => {
  Row({
    modifier: Modifier.fillMaxWidth(),
    horizontalArrangement: Arrangement.SpaceBetween,
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Checkbox({ label: task.title, checked: task.isDone, onCheckedChange: () => vm.toggle(task.id), modifier: Modifier.weight(1) });
    Button({ variant: "text", onClick: () => vm.remove(task.id), modifier: Modifier.semantics(`Delete ${task.title}`) }, () => Text("Delete"));
  });
};

export const TasksScreen = (vm: TasksViewModel) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: "stretch" }, () => {
    Text("Tasks", { as: "h1", style: Typography.headline });
    NewTask(vm);
    if (vm.couldNotSave.value) Text("The change was not saved. Try again.", { color: Colors.error, modifier: Modifier.attr("role", "alert") });
    UiStateContent({
      state: vm.tasks.value,
      labels: { loading: "Loading tasks", failed: "The tasks could not be loaded.", retry: "Try again" },
      empty: () => Text("Nothing to do.", { color: Colors.muted }),
    }, (tasks) => {
      Column({ modifier: Modifier.fillMaxWidth().then(keepFocusInside()), horizontalAlignment: "stretch" }, () => {
        for (const task of tasks) key(task.id, () => TaskRow(task, vm));
      });
      Text(`${countOpen(tasks)} of ${tasks.length} left`, { color: Colors.muted });
    });
  });
};
