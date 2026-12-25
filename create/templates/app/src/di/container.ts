import { createStoredTasks } from "../data/stored-tasks.ts";
import type { TaskRepository } from "../domain/task.ts";

/** Made when a page needs it, because there is no storage while building. */
export const tasks = (): TaskRepository => createStoredTasks(localStorage);
