/**
 * The developer panel. It is made of plain elements and not of composables. In the same page, a second composition shares
 * the runtime with the app: every run of the panel would go through the hooks it listens to, flushSync() of the page would
 * also work off the panel, and a mistake in it would be reported to the app as one of its own. It also has to work
 * while the runtime is in trouble.
 */
import type { Group } from "../../runtime/composer.ts";
import { isAlive, parentsOf, type Shown } from "./composables.ts";
import { composableDetails } from "./composable-details.ts";
import { button, el, icon, isTyping, refill } from "./elements.ts";
import type { KeptLines } from "./kept-lines.ts";
import { createLogView } from "./log-view.ts";
import { applyPageChanges } from "./page-changes.ts";
import { createPageMarks } from "./page-marks.ts";
import { createPageView } from "./page-view.ts";
import { PANEL_CSS } from "./panel-css.ts";
import { startPicking } from "./picker.ts";
import { watchPointer } from "./pointed-groups.ts";
import { createRunRecorder } from "./run-recorder.ts";
import { createRunsView, isRunShown } from "./runs-view.ts";
import { readSaved, save, type Dock } from "./saved.ts";
import { SHORTCUT_NAME } from "./shortcut.ts";
import { createSourcePlaces } from "./source-places.ts";
import { createTreeView } from "./tree-view.ts";
import { treeRows } from "./tree-rows.ts";

export interface PanelOptions {
  lines: KeptLines;
  onOpenChange(isOpen: boolean): void;
}
export interface DevPanel {
  /** `takeFocus`: opened with the keyboard, which then goes on in the panel. */
  toggle(options: { takeFocus: boolean }): void;
  /** What this tab had before a reload. */
  restore(): void;
  close(): void;
  /** For tests. */
  readonly root: ShadowRoot;
}
type Tab = "tree" | "runs" | "log" | "page";
const TABS: Record<Tab, string> = { tree: "Composables", runs: "Runs", log: "Log", page: "Page" };

/** What is shown follows the page, but not with every frame. */
const REFRESH_MS = 150;
/** Below this there is no room next to the page. */
const NARROW = 640;
const MIN = { width: 300, height: 180 };
const NEXT_DOCK: Record<Dock, Dock> = { right: "bottom", bottom: "left", left: "right" };

const focusedOnPage = (): HTMLElement | null => (document.activeElement === document.body ? null : (document.activeElement as HTMLElement | null));

export const createPanel = ({ lines, onOpenChange }: PanelOptions): DevPanel => {
  const host = document.createElement("compose-typescript-panel");
  // Closed, so that nothing on the page and no test finds what is inside.
  const root = host.attachShadow({ mode: "closed" });
  const saved = readSaved();
  let isOpen = false;
  let tab: Tab = saved.tab in TABS ? (saved.tab as Tab) : "tree";
  let shown: Shown = saved.shows;
  let { isFlashing, dock, width, height } = saved;
  let chosen: Group | null = null;
  let hasLeft = false;
  let returnTo: HTMLElement | null = null;
  let picking: { stop(): void } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const closed = new WeakSet<Group>();
  const openValues = new Set<string>();

  const refresh = (): void => {
    if (isOpen) timer ??= setTimeout(draw, REFRESH_MS);
  };
  const places = createSourcePlaces(refresh);
  const marks = createPageMarks();
  const recorder = createRunRecorder({
    onRerun: (g, record) => { if (isFlashing && isRunShown(g, record, shown, places)) marks.flash(g); },
    onActivity: refresh,
  });

  /** Opens whatever is closed around it. */
  const choose = (g: Group | null, { isRevealed = true } = {}): void => {
    chosen = g;
    hasLeft = false;
    if (g && isRevealed) for (const parent of parentsOf(g)) closed.delete(parent);
    marks.show(null);
    drawTree();
    if (g && isRevealed) tree.scrollTo(g);
    details.scrollTop = 0;
  };

  const filter = el("input", { type: "search", placeholder: "Filter", "aria-label": "Filter the composables", spellcheck: "false", on: { input: () => drawTree() } });
  const showing = el("select", {
    "aria-label": "Which composables", value: shown,
    on: { change: () => { shown = showing.value as Shown; save({ shows: shown }); drawTree(); } },
  }, el("option", { value: "own" }, "Your composables"), el("option", { value: "called" }, "And what they call"), el("option", { value: "all" }, "Everything"));
  const tree = createTreeView({
    onChoose: (g) => choose(g, { isRevealed: true }),
    onHover: marks.show,
    onToggle(g, willOpen) {
      if (willOpen) closed.delete(g);
      else closed.add(g);
      drawTree();
    },
  });
  const details = el("div", { class: "details scroll", role: "region", "aria-label": "Chosen composable", tabindex: 0, "data-id": "details" });
  watchPointer(details, marks.show);
  const treeView = el("div", { class: "view" }, el("div", { class: "bar" }, filter, showing), el("div", { class: "split" }, tree.element, details));

  const drawDetails = (): void => {
    if (isTyping(details)) return;
    if (chosen && !isAlive(chosen)) {
      chosen = null;
      hasLeft = true;
    }
    if (!chosen) {
      return refill(details, el("p", { class: "muted" }, hasLeft ? "The composable that was chosen here has left the page. Choose another one." : "Choose a composable in the tree, or an element on the page with the button at the top."));
    }
    const top = details.scrollTop;
    refill(details, ...composableDetails(chosen, { places, shown, open: openValues, onToggle: drawDetails, onChoose: choose }));
    details.scrollTop = top;
  };
  const drawTree = (): void => {
    drawDetails();
    tree.update(treeRows({ shown, filter: filter.value, closed, chosen, places }), chosen);
  };

  const runs = createRunsView({
    recorder, places, shown: () => shown, isFlashing: () => isFlashing, onHover: marks.show,
    onFlashing(next) {
      isFlashing = next;
      save({ isFlashing });
      if (!next) marks.clear();
    },
    onChoose(g) {
      openTab("tree");
      choose(g);
    },
  });
  const log = createLogView(lines, places);
  const page = createPageView();
  const views: Record<Tab, { element: HTMLElement; update(): void }> = { tree: { element: treeView, update: drawTree }, runs, log, page };

  const draw = (): void => {
    timer = null;
    if (!isOpen) return;
    applyPageChanges();
    // A dialog of the page has closed again, so the page can be used next to the panel.
    if (dialog.matches(":modal") && !pageHasModal()) present();
    views[tab].update();
  };

  const tabButtons = Object.entries(TABS).map(([name, label]) =>
    button(label, () => openTab(name as Tab), { role: "tab", id: `tab-${name}`, "aria-controls": `view-${name}` }));
  const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Developer panel" }, ...tabButtons);
  tabs.addEventListener("keydown", (event) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const names = Object.keys(TABS) as Tab[];
    const next = names[(names.indexOf(tab) + by + names.length) % names.length];
    openTab(next);
    root.getElementById(`tab-${next}`)?.focus();
  });
  const openTab = (next: Tab): void => {
    tab = next;
    save({ tab });
    for (const [name, { element }] of Object.entries(views)) {
      const isActive = name === tab;
      element.hidden = !isActive;
      const own = root.getElementById(`tab-${name}`)!;
      own.setAttribute("aria-selected", String(isActive));
      own.tabIndex = isActive ? 0 : -1;
    }
    views[tab].update();
  };
  for (const [name, { element }] of Object.entries(views)) {
    element.id = `view-${name}`;
    element.setAttribute("role", "tabpanel");
    element.setAttribute("aria-labelledby", `tab-${name}`);
  }

  const pick = (): void => {
    if (picking) return stopPicking();
    pickButton.setAttribute("aria-pressed", "true");
    const from = returnTo?.isConnected ? returnTo : focusedOnPage() !== host ? focusedOnPage() : null;
    const started = startPicking({
      from, shown, places, marks, host,
      onPick(g) {
        stopPicking();
        if (!g) return;
        openTab("tree");
        choose(g);
        tree.focus();
      },
    });
    picking = started;
    root.append(started.layer);
    // The page has to be reachable, also where the panel is, and also while it has a modal dialog of its own.
    if (dialog.matches(":modal")) {
      dialog.close();
      dialog.show();
    }
    dialog.classList.add("away");
    clipMarks();
    started.layer.focus({ preventScroll: true });
  };
  const stopPicking = (): void => {
    if (!picking) return;
    picking.stop();
    picking = null;
    pickButton.setAttribute("aria-pressed", "false");
    dialog.classList.remove("away");
    present();
    clipMarks();
    pickButton.focus({ preventScroll: true });
  };
  const pickButton = button("Choose an element on the page", pick, { class: "square", "aria-pressed": false, "aria-label": "Choose an element on the page", title: "Choose an element on the page" }, icon("pick"));

  const currentDock = (): Dock => (innerWidth < NARROW ? "bottom" : dock);
  const dockButton = button("Move the panel", () => {
    dock = NEXT_DOCK[dock];
    save({ dock });
    layOut();
  }, { class: "square" });
  const grip = el("div", { class: "grip", role: "separator", tabindex: 0, "aria-label": "Size of the panel" });
  const layOut = (): void => {
    const at = currentDock();
    dialog.dataset.dock = at;
    dialog.style.setProperty("--width", `${width}px`);
    dialog.style.setProperty("--height", `${height}px`);
    const next = NEXT_DOCK[dock];
    const label = next === "bottom" ? "Move the panel to the bottom" : `Move the panel to the ${next}`;
    dockButton.replaceChildren(icon(next));
    dockButton.setAttribute("aria-label", label);
    dockButton.title = label;
    dockButton.hidden = innerWidth < NARROW;
    grip.setAttribute("aria-orientation", at === "bottom" ? "horizontal" : "vertical");
    const [size, most] = at === "bottom" ? [height, innerHeight - 40] : [width, innerWidth - 40];
    clipMarks();
    for (const [name, value] of Object.entries({ now: Math.min(size, most), min: at === "bottom" ? MIN.height : MIN.width, max: most })) grip.setAttribute(`aria-value${name}`, String(value));
  };
  /** The frames on the page end where the panel starts. */
  const clipMarks = (): void => {
    const { width: wide, height: high } = dialog.getBoundingClientRect();
    marks.leaveOut(picking ? {} : { [currentDock()]: currentDock() === "bottom" ? high : wide });
  };
  const resize = (size: number): void => {
    if (currentDock() === "bottom") height = Math.round(Math.max(MIN.height, Math.min(innerHeight - 40, size)));
    else width = Math.round(Math.max(MIN.width, Math.min(innerWidth - 40, size)));
    layOut();
  };
  grip.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    const move = ({ clientX, clientY }: PointerEvent): void => resize({ right: innerWidth - clientX, left: clientX, bottom: innerHeight - clientY }[currentDock()]);
    grip.addEventListener("pointermove", move);
    const stop = (): void => {
      grip.removeEventListener("pointermove", move);
      save({ width, height });
    };
    grip.addEventListener("lostpointercapture", stop, { once: true });
  });
  grip.addEventListener("keydown", (event) => {
    const larger = { right: "ArrowLeft", left: "ArrowRight", bottom: "ArrowUp" }[currentDock()];
    const smaller = { right: "ArrowRight", left: "ArrowLeft", bottom: "ArrowDown" }[currentDock()];
    if (event.key !== larger && event.key !== smaller) return;
    event.preventDefault();
    resize((currentDock() === "bottom" ? height : width) + (event.key === larger ? 24 : -24));
    save({ width, height });
  });

  const dialog = el("dialog", { "aria-label": "Developer panel", tabindex: -1 },
    grip,
    el("div", { class: "frame-of-panel" },
      el("div", { class: "tools" }, tabs, pickButton, dockButton,
        button("Close", () => close(), { class: "square", "aria-label": "Close the panel", title: `Close (${SHORTCUT_NAME})` }, icon("close"))),
      el("div", { class: "views" }, ...Object.values(views).map(({ element }) => element))));
  root.append(el("style", {}, PANEL_CSS), marks.layer, dialog);

  const pageHasModal = (): boolean => [...document.querySelectorAll("dialog")].some((other) => other.matches(":modal"));
  /** While the page has a modal dialog, nothing outside of it can be used, unless it is one as well. */
  const present = (): void => {
    const isModal = pageHasModal() && typeof dialog.showModal === "function";
    if (dialog.open) {
      if (dialog.matches(":modal") === isModal) return;
      dialog.close();
    }
    // A dialog takes the focus when it opens, also one that is not modal.
    const before = focusedOnPage();
    if (isModal) dialog.showModal();
    else if (typeof dialog.show === "function") dialog.show();
    else dialog.setAttribute("open", "");
    if (before && before !== host && !isModal) before.focus({ preventScroll: true });
  };
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault(); // Escape in a modal one; handled below, where it is the same for both
  });

  // The page must not take keys or clicks for its own. Fields of the panel are not fields of the page either.
  for (const type of ["keydown", "keyup", "keypress", "input", "change", "beforeinput", "pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "touchstart", "touchend", "wheel", "focusin", "focusout", "copy", "cut", "paste"]) {
    host.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  }
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault(); // or a dialog of the page below would close with it
    close();
  });

  const followTheme = (): void => {
    const { theme } = document.documentElement.dataset;
    if (theme) host.dataset.theme = theme;
    else delete host.dataset.theme;
  };
  const watcher = new MutationObserver(() => {
    followTheme();
    applyPageChanges(); // the app sets the direction itself when the language changes
  });
  const connect = (): void => {
    if (!host.isConnected) document.documentElement.append(host);
    followTheme();
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "dir"] });
  };

  const open = (takeFocus: boolean): void => {
    returnTo = focusedOnPage();
    isOpen = true;
    connect();
    present();
    layOut();
    recorder.start();
    lines.onChange = refresh;
    void places.loadFiles();
    openTab(tab);
    addEventListener("resize", layOut);
    save({ isOpen });
    onOpenChange(true);
    if (takeFocus) root.getElementById(`tab-${tab}`)?.focus({ preventScroll: true });
  };
  const close = (): void => {
    if (!isOpen) return;
    picking?.stop();
    picking = null;
    dialog.classList.remove("away");
    const hadFocus = document.activeElement === host;
    isOpen = false;
    if (timer) clearTimeout(timer);
    timer = null;
    recorder.stop();
    marks.clear();
    lines.onChange = null;
    removeEventListener("resize", layOut);
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    save({ isOpen });
    onOpenChange(false);
    if (hadFocus && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  };

  if (import.meta.hot) {
    import.meta.hot.on("vite:beforeUpdate", () => { recorder.isUpdatingCode = true; });
    import.meta.hot.on("vite:afterUpdate", () => {
      recorder.isUpdatingCode = false;
      places.forget();
      refresh();
    });
  }

  return {
    root,
    toggle({ takeFocus }) {
      if (!isOpen) open(takeFocus);
      // The keys lead from the page to the panel first, and close it from there.
      else if (takeFocus && document.activeElement !== host) {
        returnTo = focusedOnPage();
        present();
        root.getElementById(`tab-${tab}`)?.focus({ preventScroll: true });
      } else close();
    },
    restore() {
      connect();
      applyPageChanges();
      // The values of a design system are only known once the app has loaded it.
      addEventListener("load", () => setTimeout(applyPageChanges, 500), { once: true });
      if (readSaved().isOpen && !isOpen) open(false);
    },
    close,
  };
};
