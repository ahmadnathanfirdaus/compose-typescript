import { expect, it, vi } from "vitest";
import { ViewModel, onErrorReport, type ErrorReport } from "../src/framework.ts";

class Orders extends ViewModel {}

it("an error in viewModelScope is reported and still reaches the browser, unless the work was cancelled", async () => {
  const reports: ErrorReport[] = [];
  const stop = onErrorReport((report) => reports.push(report));
  const unhandled = vi.fn();
  process.on("unhandledRejection", unhandled);
  const viewModel = new Orders();
  const late = viewModel.viewModelScope.launch(async () => {
    await new Promise((done) => setTimeout(done, 5));
    throw new Error("too late");
  });
  late.cancel();
  viewModel.viewModelScope.launch(async () => { throw new Error("no network"); });
  await new Promise((done) => setTimeout(done, 20));
  process.off("unhandledRejection", unhandled);
  stop();
  expect(reports.map((r) => [(r.error as Error).message, r.during, r.isHandled])).toEqual([["no network", "event", false]]);
  expect(unhandled).toHaveBeenCalledOnce();
});
