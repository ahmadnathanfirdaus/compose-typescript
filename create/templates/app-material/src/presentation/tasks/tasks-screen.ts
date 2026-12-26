import { Form, Modifier, key, keepFocusInside, type UiState } from "compose-typescript";
import {
  Alert, Button, Checkbox, CircularProgress, Divider, IconButton, List, ListItem, Paper, Stack, SvgIcon, TextField, Typography,
} from "compose-typescript/material";
import { countOpen, type Task } from "../../domain/task.ts";
import type { TasksViewModel } from "./tasks-view-model.ts";

const CROSS = "M19 6.400L17.600 5 12 10.600 6.400 5 5 6.400l5.600 5.600L5 17.600 6.400 19l5.600-5.600 5.600 5.600 1.400-1.400-5.600-5.600z";

const NewTask = (vm: TasksViewModel) => {
  Form({ label: "New task", onSubmit: vm.add }, () => {
    Stack({ direction: "row", spacing: 1.5, alignItems: "stretch" }, () => {
      TextField({ label: "New task", value: vm.draft.value, onValueChange: (text) => (vm.draft.value = text), modifier: Modifier.weight(1) });
      Button({ type: "submit", variant: "contained" }, () => Typography("Add"));
    });
  });
};

const TaskRow = (task: Task, vm: TasksViewModel) => {
  ListItem({
    secondaryAction: () => IconButton({ edge: "end", contentDescription: `Delete ${task.title}`, onClick: () => vm.remove(task.id) }, () => SvgIcon(CROSS)),
  }, () => {
    Checkbox({ label: task.title, checked: task.isDone, onCheckedChange: () => vm.toggle(task.id) });
  });
};

const Tasks = (state: UiState<Task[]>, vm: TasksViewModel) => {
  if (state.status === "loading") return CircularProgress({ contentDescription: "Loading tasks" });
  if (state.status === "error") {
    return Alert({ severity: "error", action: () => Button({ color: "inherit", size: "small", onClick: vm.refresh }, () => Typography("Try again")) }, () => {
      Typography("The tasks could not be loaded.");
    });
  }
  const tasks = state.data;
  if (!tasks.length) return Typography("Nothing to do.", { color: "textSecondary" });
  Paper({ modifier: keepFocusInside() }, () => {
    List(() => {
      tasks.forEach((task, i) => key(task.id, () => {
        if (i) Divider();
        TaskRow(task, vm);
      }));
    });
  });
  Typography(`${countOpen(tasks)} of ${tasks.length} left`, { variant: "body2", color: "textSecondary" });
};

export const TasksScreen = (vm: TasksViewModel) => {
  Stack({ spacing: 2.5 }, () => {
    Typography("Tasks", { variant: "h4", as: "h1" });
    NewTask(vm);
    if (vm.couldNotSave.value) Alert({ severity: "error" }, () => Typography("The change was not saved. Try again."));
    Tasks(vm.tasks.value, vm);
  });
};
