import { Alignment, Arrangement, BasicText, Column, Form, Modifier, Row, key, keepFocusInside, type UiState } from "compose-typescript";
import { Button } from "../../components/button.ts";
import { CheckRow } from "../../components/check-row.ts";
import { TextField } from "../../components/text-field.ts";
import { countOpen, type Task } from "../../domain/task.ts";
import { ThemeScope, theme } from "../../theme.ts";
import type { TasksViewModel } from "./tasks-view-model.ts";

const { colors, corners, space, text } = theme;

const NewTask = (vm: TasksViewModel) => {
  Form({ label: "New task", onSubmit: vm.add }, () => {
    Row({ horizontalArrangement: Arrangement.spacedBy(space.s), verticalAlignment: Alignment.Bottom }, () => {
      TextField({ label: "New task", value: vm.draft.value, onValueChange: (value) => (vm.draft.value = value), modifier: Modifier.weight(1) });
      Button({ type: "submit" }, () => BasicText("Add"));
    });
  });
};

const TaskRow = (task: Task, vm: TasksViewModel) => {
  Row({ as: "li", horizontalArrangement: Arrangement.spacedBy(space.s), verticalAlignment: Alignment.CenterVertically }, () => {
    CheckRow({ label: task.title, checked: task.isDone, onCheckedChange: () => vm.toggle(task.id), modifier: Modifier.weight(1) });
    Button({ contentDescription: `Delete ${task.title}`, onClick: () => vm.remove(task.id), modifier: Modifier.background("transparent").color(colors.ink) }, () => BasicText("Delete"));
  });
};

/** In here `ink` and `paper` mean something else, so what is inside fits without knowing where it is. */
const Summary = (left: number, all: number) => {
  ThemeScope({ colors: { paper: colors.accent, ink: colors.onAccent } }, () => {
    Column({ modifier: Modifier.background(colors.paper).color(colors.ink).borderRadius(corners.control).padding(space.l).semantics({ liveRegion: "polite" }) }, () => {
      BasicText(`${left} of ${all} left`, { style: text.title });
    });
  });
};

const Tasks = (state: UiState<Task[]>, vm: TasksViewModel) => {
  if (state.status === "loading") return BasicText("Loading tasks", { color: colors.quiet, modifier: Modifier.attr("role", "status") });
  if (state.status === "error") {
    BasicText("The tasks could not be loaded.", { modifier: Modifier.attr("role", "alert") });
    return Button({ onClick: vm.refresh, modifier: Modifier.wrapContentWidth() }, () => BasicText("Try again"));
  }
  const tasks = state.data;
  if (!tasks.length) return BasicText("Nothing to do.", { color: colors.quiet });
  Summary(countOpen(tasks), tasks.length);
  Column({ as: "ul", modifier: keepFocusInside(), horizontalAlignment: "stretch" }, () => {
    for (const task of tasks) key(task.id, () => TaskRow(task, vm));
  });
};

export const TasksScreen = (vm: TasksViewModel) => {
  Column({ verticalArrangement: Arrangement.spacedBy(space.l), horizontalAlignment: "stretch" }, () => {
    BasicText("Tasks", { as: "h1", style: text.title });
    NewTask(vm);
    if (vm.couldNotSave.value) BasicText("The change was not saved. Try again.", { modifier: Modifier.attr("role", "alert") });
    Tasks(vm.tasks.value, vm);
  });
};
