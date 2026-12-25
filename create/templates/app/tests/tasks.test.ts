import { flushSync } from "compose-typescript";
import { renderWithRouter } from "compose-typescript/testing";
import { expect, test, vi } from "vitest";
import { createStoredTasks } from "../src/data/stored-tasks.ts";
import { cleanTitle, type Task, type TaskRepository } from "../src/domain/task.ts";
import { TasksScreen } from "../src/presentation/tasks/tasks-screen.ts";
import { TasksViewModel } from "../src/presentation/tasks/tasks-view-model.ts";

const inMemory = (saved: Task[] = []): TaskRepository => ({
  list: async () => saved,
  save: async (tasks) => { saved = tasks; },
});
const titlesOf = (vm: TasksViewModel) => (vm.tasks.value.status === "success" ? vm.tasks.value.data.map((task) => task.title) : vm.tasks.value.status);

test("a title has one line and no empty ends", () => {
  expect([cleanTitle("  Buy \n rice "), cleanTitle("   ")]).toEqual(["Buy rice", null]);
});

test("adds a task and keeps it", async () => {
  const repository = inMemory();
  const vm = new TasksViewModel(repository);
  await vi.waitFor(() => expect(titlesOf(vm)).toEqual([]));
  vm.draft.value = "Buy rice";
  vm.add();
  expect([titlesOf(vm), vm.draft.value]).toEqual([["Buy rice"], ""]);
  await vi.waitFor(async () => expect(await repository.list(AbortSignal.timeout(1000))).toHaveLength(1));
  vm.clear();
});

test("goes back when a change could not be saved", async () => {
  const vm = new TasksViewModel({ ...inMemory(), save: async () => { throw new Error("full"); } });
  await vi.waitFor(() => expect(titlesOf(vm)).toEqual([]));
  vm.draft.value = "Buy rice";
  vm.add();
  await vi.waitFor(() => expect(vm.couldNotSave.value).toBe(true));
  expect(titlesOf(vm)).toEqual([]);
  vm.clear();
});

test("ignores what it did not write itself", async () => {
  localStorage.setItem("tasks", JSON.stringify([{ id: "1", title: "Buy rice", isDone: false }, { id: 2 }, null]));
  expect(await createStoredTasks(localStorage).list(AbortSignal.timeout(1000))).toHaveLength(1);
  localStorage.setItem("tasks", "not JSON");
  expect(await createStoredTasks(localStorage).list(AbortSignal.timeout(1000))).toEqual([]);
});

test("shows the tasks, and ticks one off", async () => {
  const vm = new TasksViewModel(inMemory([{ id: "1", title: "Buy rice", isDone: false }]));
  const screen = renderWithRouter(() => TasksScreen(vm));
  await vi.waitFor(() => expect(screen.container.textContent).toContain("1 of 1 left"));
  screen.container.querySelector<HTMLInputElement>("input[type=checkbox]")!.click();
  flushSync();
  expect(screen.container.textContent).toContain("0 of 1 left");
  screen.dispose();
  vm.clear();
});
