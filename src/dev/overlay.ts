import type { ErrorDetails } from "./error-details.ts";
import { OVERLAY_CSS } from "./overlay-css.ts";
import { button, detailParts, element, scrollToMark } from "./overlay-parts.ts";

export interface ShownError extends ErrorDetails {
  count: number;
}
export interface ErrorOverlay {
  /** Covers the page, or only leaves a note when the page still works. */
  show(error: ShownError): void;
  clear(): void;
}

const TAG = "compose-typescript-errors";

const focusedElement = (): HTMLElement | null => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active as HTMLElement | null;
};

/** Built when the first error arrives. */
const createView = (actions: { move(by: number): void; close(): void; open(): void; dismiss(): void }) => {
  const host = document.createElement(TAG);
  const root = host.attachShadow({ mode: "open" });
  const title = element("h2", { id: "title" });
  const message = element("p", { class: "message", id: "message", "aria-live": "polite" });
  const details = element("div");
  details.style.display = "contents";
  const position = element("span");
  const pages = element("nav", { "aria-label": "Errors" }, button("‹", () => actions.move(-1), { "aria-label": "Previous error" }), position,
    button("›", () => actions.move(1), { "aria-label": "Next error" }));
  const dialog = element("dialog", { tabindex: "-1" },
    element("header", {}, title, pages, button("Close", actions.close)), element("div", { class: "body" }, message, details));
  dialog.setAttribute("aria-labelledby", "title");
  dialog.setAttribute("aria-describedby", "message");

  const noteText = button("", actions.open, { "aria-haspopup": "dialog" });
  // Screen readers announce changes of an element that was there before, so this one stays outside of the note.
  const announcement = element("p", { class: "hidden", role: "status" });
  const note = element("aside", { "aria-label": "Errors" }, noteText, button("Dismiss", actions.dismiss));
  note.hidden = true;
  root.append(element("style", {}, OVERLAY_CSS), dialog, note, announcement);

  dialog.addEventListener("cancel", actions.close); // Escape
  // The page must not take keys for its own.
  for (const type of ["keydown", "keyup", "keypress"]) {
    host.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape" && dialog.classList.contains("fallback")) actions.close();
    });
  }
  return { host, dialog, title, message, details, position, pages, note, noteText, announcement };
};

/** The same mistake can be reached in several ways, each with a stack of its own. */
const isSame = (a: ShownError, b: ShownError): boolean => a.message === b.message && a.during === b.during && a.place?.name === b.place?.name;

export const createErrorOverlay = (): ErrorOverlay => {
  let view: ReturnType<typeof createView> | null = null;
  let errors: ShownError[] = [];
  let index = 0;
  let returnTo: HTMLElement | null = null;

  const render = () => {
    if (!view) return;
    const error = errors[index];
    if (!error) return;
    const { dialog, title, message, details, position, pages, noteText } = view;
    title.textContent = error.title + (error.count > 1 ? ` (${error.count} times)` : "");
    const text = error.name === "Error" ? error.message : `${error.name}: ${error.message}`;
    if (message.textContent !== text) message.textContent = text;
    details.replaceChildren(...detailParts(error));
    pages.hidden = errors.length < 2;
    position.textContent = `${index + 1} of ${errors.length}`;
    const latest = errors[errors.length - 1];
    noteText.textContent = `${errors.length > 1 ? `${errors.length} errors` : latest.handledBy ? "Handled error" : "Error"}: ${latest.message}`;
    dialog.scrollTop = 0;
    if (dialog.open) scrollToMark(details);
  };

  const open = () => {
    if (!view || view.dialog.open) return;
    const { dialog } = view;
    returnTo = focusedElement();
    if (typeof dialog.showModal === "function") dialog.showModal(); // above everything, also above dialogs of the app
    else {
      dialog.classList.add("fallback");
      dialog.setAttribute("open", "");
    }
    view.note.hidden = true;
    scrollToMark(view.details);
    dialog.focus({ preventScroll: true });
  };
  const hide = () => {
    if (!view?.dialog.open) return;
    if (typeof view.dialog.close === "function") view.dialog.close();
    else view.dialog.removeAttribute("open");
  };
  const clear = () => {
    const wasOpen = view?.dialog.open;
    hide();
    view?.host.remove();
    view = null;
    errors = [];
    index = 0;
    if (wasOpen && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    returnTo = null;
  };
  /** Errors that an ErrorBoundary handled stay within reach. */
  const close = () => {
    const handled = errors.filter((error) => error.handledBy === "boundary");
    const back = returnTo;
    if (!handled.length) return clear();
    hide();
    errors = handled;
    index = 0;
    render();
    view!.note.hidden = false;
    (back?.isConnected ? back : view!.noteText).focus({ preventScroll: true });
  };
  const move = (by: number) => {
    index = (index + by + errors.length) % errors.length;
    render();
  };

  const connect = () => {
    view ??= createView({ move, close, open, dismiss: clear });
    if (!view.host.isConnected) document.documentElement.append(view.host);
    const { theme } = document.documentElement.dataset;
    if (theme) view.host.dataset.theme = theme;
    else delete view.host.dataset.theme;
    return view;
  };

  return {
    show(error) {
      const known = errors.findIndex((other) => isSame(other, error));
      if (known < 0) errors.push(error);
      else errors[known] = error;
      const { dialog, note, announcement } = connect();
      if (dialog.open) return render(); // whoever reads the first error is not taken away from it
      index = errors.indexOf(error);
      render();
      if (error.handledBy !== "boundary") return open();
      note.hidden = false;
      setTimeout(() => (announcement.textContent = view?.noteText.textContent ?? ""), 100);
    },
    clear,
  };
};
