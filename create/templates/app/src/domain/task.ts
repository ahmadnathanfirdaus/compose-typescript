export interface Task {
  id: string;
  title: string;
  isDone: boolean;
}

/** What the app needs from a place that keeps tasks. The layer data decides where that is. */
export interface TaskRepository {
  list(signal: AbortSignal): Promise<Task[]>;
  save(tasks: Task[]): Promise<void>;
}

const MAX_TITLE = 120;

/** The title as it will be kept, or null when there is nothing to keep. */
export const cleanTitle = (text: string): string | null => text.trim().replace(/\s+/g, " ").slice(0, MAX_TITLE) || null;

export const countOpen = (tasks: readonly Task[]): number => tasks.filter((task) => !task.isDone).length;
