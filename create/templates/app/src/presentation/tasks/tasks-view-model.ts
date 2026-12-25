import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { cleanTitle, type Task, type TaskRepository } from "../../domain/task.ts";

export class TasksViewModel extends ViewModel {
  readonly tasks = mutableStateOf<UiState<Task[]>>(UiState.loading);
  readonly draft = mutableStateOf("");
  readonly couldNotSave = mutableStateOf(false);
  private readonly repository: TaskRepository;

  constructor(repository: TaskRepository) {
    super();
    this.repository = repository;
    this.refresh();
  }

  refresh = () => {
    this.tasks.value = UiState.refreshing(this.tasks.value);
    this.viewModelScope.launch(async (signal) => {
      try {
        const tasks = await this.repository.list(signal);
        if (!signal.aborted) this.tasks.value = UiState.success(tasks);
      } catch (error) {
        if (!signal.aborted) this.tasks.value = UiState.failed(this.tasks.value, error, this.refresh);
      }
    });
  };

  add = () => {
    const title = cleanTitle(this.draft.value);
    if (!title) return;
    this.draft.value = "";
    this.change((tasks) => [...tasks, { id: crypto.randomUUID(), title, isDone: false }]);
  };

  toggle = (id: string) => this.change((tasks) => tasks.map((task) => (task.id === id ? { ...task, isDone: !task.isDone } : task)));

  remove = (id: string) => this.change((tasks) => tasks.filter((task) => task.id !== id));

  /** Shows the result at once, and goes back when it could not be saved. */
  private change(update: (tasks: Task[]) => Task[]) {
    const before = this.tasks.value;
    if (before.status !== "success") return;
    const tasks = update(before.data);
    const after = UiState.success(tasks);
    this.tasks.value = after;
    this.couldNotSave.value = false;
    this.viewModelScope.launch(async (signal) => {
      try {
        await this.repository.save(tasks);
      } catch {
        if (signal.aborted) return;
        this.couldNotSave.value = true;
        // Something newer may be on the page by now.
        if (this.tasks.value === after) this.tasks.value = before;
      }
    });
  }
}
