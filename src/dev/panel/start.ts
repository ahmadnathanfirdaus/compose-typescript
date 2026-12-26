/**
 * The developer panel, as far as every page of the dev server loads it: the handle, the keys, and the last lines of the log.
 * Everything else is fetched when somebody opens it. Only plugin/dev-panel.js loads this, so builds never contain it.
 */
import { createHandle } from "./handle.ts";
import { keepLines } from "./kept-lines.ts";
import type { DevPanel } from "./panel.ts";
import { readSaved } from "./saved.ts";
import { isShortcut } from "./shortcut.ts";

const lines = keepLines();
let loading: Promise<DevPanel> | null = null;

const load = (): Promise<DevPanel> =>
  (loading ??= import("./panel.ts").then(({ createPanel }) => createPanel({ lines, onOpenChange: (isOpen) => handle?.setOpen(isOpen) })));
const run = (action: (panel: DevPanel) => void): void => {
  load().then(action).catch((error) => {
    loading = null;
    console.error("The developer panel could not be opened.", error);
  });
};

/** Tests that drive a browser look for buttons, and click at places on the page. The keys still work there. */
const handle = navigator.webdriver ? null : createHandle(() => run((panel) => panel.toggle({ takeFocus: false })));

// Before the page gets them, or a field that has the focus would take the letter.
addEventListener("keydown", (event) => {
  if (!isShortcut(event)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  run((panel) => panel.toggle({ takeFocus: true }));
}, { capture: true });

const { isOpen, page } = readSaved();
if (isOpen || Object.keys(page).length) run((panel) => panel.restore());
