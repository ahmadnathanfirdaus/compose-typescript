import type { Task, TaskRepository } from "../domain/task.ts";

const KEY = "tasks";

const isTask = (value: unknown): value is Task => {
  const task = value as Partial<Task> | null;
  return typeof task?.id === "string" && typeof task.title === "string" && typeof task.isDone === "boolean";
};

/** Keeps the tasks in the browser. What other code wrote there is not trusted. */
export const createStoredTasks = (storage: Storage): TaskRepository => ({
  list: async () => {
    try {
      const saved: unknown = JSON.parse(storage.getItem(KEY) ?? "[]");
      return Array.isArray(saved) ? saved.filter(isTask) : [];
    } catch {
      return [];
    }
  },
  save: async (tasks) => storage.setItem(KEY, JSON.stringify(tasks)),
});
