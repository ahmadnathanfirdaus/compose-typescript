import { rememberViewModel } from "compose-typescript";
import { tasks } from "../../di/container.ts";
import { TasksScreen } from "../tasks/tasks-screen.ts";
import { TasksViewModel } from "../tasks/tasks-view-model.ts";

export const meta = { title: "Tasks" };

const TasksPage = () => TasksScreen(rememberViewModel(() => new TasksViewModel(tasks())));
export default TasksPage;
