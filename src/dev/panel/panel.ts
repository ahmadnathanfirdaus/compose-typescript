/**
 * The developer panel. It is made of plain elements and not of composables. In the same page, a second composition shares
 * the runtime with the app: every run of the panel would go through the hooks it listens to, flushSync() of the page would
 * also work off the panel, and a mistake in it would be reported to the app as one of its own. It also has to work
 * while the runtime is in trouble.
 *
 * While the page has a frame of its own, all of this runs in the frame, where the runtime is, and only the elements of the panel are
 * outside of it. See ../stage/stage.ts.
 */
import type { Group } from "../../runtime/composer.ts";
import { createNetworkView } from "../network/network-view.ts";
import { keepSignClear } from "../network/pretend-sign.ts";
import type { NetworkNotes } from "../network/watch-network.ts";
import { findings } from "../findings/finding-store.ts";
import { createFindingsView } from "../findings/findings-view.ts";
import { createStateWrites } from "../findings/state-users.ts";
import { STATE_USERS_CSS, stateUsers } from "../findings/state-users-view.ts";
import { NOBODY, type StartedWorkWatch } from "../findings/started-work.ts";
import { createRecordingView } from "../recording/recording-view.ts";
import { handOver, takeOver, whatWouldBeLost } from "../stage/hand-over.ts";
import { frameBan } from "../stage/frame-rules.ts";
import { mayHaveStage, stageLink, type StageLink } from "../stage/link.ts";
import { isAlive, parentsOf, rootsOf, type Shown } from "./composables.ts";
import { composableDetails } from "./composable-details.ts";
import { button, el, icon, isTyping, refill } from "./elements.ts";
import type { KeptLines } from "./kept-lines.ts";
import { createLogView } from "./log-view.ts";
import { applyPageChanges, followPageChanges } from "./page-changes.ts";
import { createPageMarks } from "./page-marks.ts";
import { pageSwitches } from "./page-switches.ts";
import { breakpoints, createPageView } from "./page-view.ts";
import { PANEL_CSS } from "./panel-css.ts";
import { startPicking } from "./picker.ts";
import { watchPointer } from "./pointed-groups.ts";
import { sourceOf } from "./values.ts";
import { createRunRecorder } from "./run-recorder.ts";
import { createRunsView, isRunShown } from "./runs-view.ts";
import { readSaved, save, type Dock } from "./saved.ts";
import { SHORTCUT_NAME } from "./shortcut.ts";
import { createSourcePlaces } from "./source-places.ts";
import { createTreeView } from "./tree-view.ts";
import { treeRows } from "./tree-rows.ts";

export interface PanelOptions {
  lines: KeptLines;
  /** Without it, there is no tab for requests. */
  network?: NetworkNotes;
  /** Tells a recording which click led to something. */
  origin?: StartedWorkWatch["origin"];
  onOpenChange(isOpen: boolean): void;
}
export interface DevPanel {
  /** `takeFocus`: opened with the keyboard, which then goes on in the panel. */
  toggle(options: { takeFocus: boolean }): void;
  /** What this tab had before a reload. */
  restore(): void;
  /** Opens the panel at one of its tabs. A name that does not exist leaves the tab as it is. */
  openTab(name: string): void;
  close(): void;
  /** For tests. */
  readonly root: ShadowRoot;
}
/** Everything that a tab is. To add one, add it to `views` in createPanel(). */
export interface PanelTab {
  /** Also what openTab() takes. */
  name: string;
  label: string;
  element: HTMLElement;
  /** When it is opened, and now and then while it is open. */
  update(): void;
}

/** What is shown follows the page, but not with every frame. */
const REFRESH_MS = 150;
/** Below this there is no room next to the page. */
const NARROW = 640;
const MIN = { width: 300, height: 180 };
const NEXT_DOCK: Record<Dock, Dock> = { right: "bottom", bottom: "left", left: "right" };

/** A page that is only shown next to the main one, in another size. */
const createSidePanel = (link: StageLink): DevPanel => ({
  root: document.createElement("div").attachShadow({ mode: "closed" }),
  toggle: () => link.toggle(), restore: followPageChanges, openTab() {}, close() {},
});

const focusedOnPage = (): HTMLElement | null => (document.activeElement === document.body ? null : (document.activeElement as HTMLElement | null));

export const createPanel = ({ lines, network, origin = () => NOBODY, onOpenChange }: PanelOptions): DevPanel => {
  const link = stageLink();
  if (link && !link.isMain) return createSidePanel(link);
  /** Where the panel is: around the page, or on it. */
  const outside = link?.window ?? window;
  const host = document.createElement("compose-typescript-panel");
  // Closed, so that nothing on the page and no test finds what is inside.
  const root = host.attachShadow({ mode: "closed" });
  /** What is drawn on the page has to be in the page. */
  const pageHost = link ? document.createElement("compose-typescript-marks") : host;
  const pageRoot = link ? pageHost.attachShadow({ mode: "closed" }) : root;
  const saved = readSaved();
  let isOpen = false;
  let { tab } = saved;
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

  const writes = createStateWrites(origin);
  /** Whose readers and writers are shown in place of the composable. Weak, because the page may let go of it. */
  let state: { name: string; value: WeakRef<object> } | null = null;

  /** Opens whatever is closed around it. */
  const choose = (g: Group | null, { isRevealed = true } = {}): void => {
    chosen = g;
    state = null;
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
    const value = state?.value.deref();
    const source = sourceOf(value);
    refill(details, ...(state && value && source
      ? stateUsers({ source, value, name: state.name, writes, places, onChoose: choose, onBack: () => showUsers(null) })
      : composableDetails(chosen, { places, shown, open: openValues, onToggle: drawDetails, onChoose: choose, onUsers: (of, name) => showUsers({ name, value: new WeakRef(of) }) })));
    details.scrollTop = top;
  };
  const showUsers = (next: typeof state): void => {
    state = next;
    drawDetails();
    details.scrollTop = 0;
    // The button that had the focus is gone.
    if (next) details.querySelector("button")?.focus({ preventScroll: true });
    else details.focus({ preventScroll: true });
  };
  const drawTree = (): void => {
    drawDetails();
    tree.update(treeRows({ shown, filter: filter.value, closed, chosen, places }), chosen);
  };

  const showInTree = (g: Group): void => {
    openTab("tree");
    choose(g);
  };
  const found = createFindingsView({ findings, onChoose: showInTree, onHover: marks.show });
  findings.onChange(refresh);
  const recording = createRecordingView({ origin });
  const runs = createRunsView({
    recorder, places, shown: () => shown, isFlashing: () => isFlashing, onHover: marks.show,
    onFlashing(next) {
      isFlashing = next;
      save({ isFlashing });
      if (!next) marks.clear();
    },
    onChoose: showInTree,
  });
  const log = createLogView(lines, places);
  const page = createPageView(places);
  const requests = network && createNetworkView(network, places, refresh);
  /** In this order. A new tab is one more line here. */
  const views: readonly PanelTab[] = [
    { name: "tree", label: "Composables", element: treeView, update: drawTree },
    { name: "findings", label: "Findings", ...found },
    { name: "runs", label: "Runs", ...runs },
    { name: "recording", label: "Recording", ...recording },
    { name: "log", label: "Log", ...log },
    ...(requests ? [{ name: "network", label: "Network", ...requests }] : []),
    { name: "page", label: "Page", ...page },
  ];
  /** The first one, when a tab that was saved is gone. */
  const currentView = (): PanelTab => views.find(({ name }) => name === tab) ?? views[0];

  const draw = (): void => {
    timer = null;
    if (!isOpen) return;
    applyPageChanges();
    link?.update();
    // A dialog of the page has closed again, so the page can be used next to the panel.
    if (dialog.matches(":modal") && !pageHasModal()) present();
    currentView().update();
  };

  const tabButtons = views.map(({ name, label }) =>
    button(label, () => openTab(name), { role: "tab", id: `tab-${name}`, "aria-controls": `view-${name}` }));
  const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Developer panel" }, ...tabButtons);
  tabs.addEventListener("keydown", (event) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = views[(views.indexOf(currentView()) + by + views.length) % views.length].name;
    openTab(next);
    root.getElementById(`tab-${next}`)?.focus();
  });
  const openTab = (next: string): void => {
    tab = next;
    save({ tab });
    const current = currentView();
    for (const { name, element } of views) {
      const isActive = name === current.name;
      element.hidden = !isActive;
      const own = root.getElementById(`tab-${name}`)!;
      own.setAttribute("aria-selected", String(isActive));
      own.tabIndex = isActive ? 0 : -1;
      if (isActive) own.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
    current.update();
  };
  for (const { name, element } of views) {
    element.id = `view-${name}`;
    element.setAttribute("role", "tabpanel");
    element.setAttribute("aria-labelledby", `tab-${name}`);
  }

  const pick = (): void => {
    if (picking) return stopPicking();
    pickButton.setAttribute("aria-pressed", "true");
    const from = returnTo?.isConnected ? returnTo : focusedOnPage() !== pageHost ? focusedOnPage() : null;
    const started = startPicking({
      from, shown, places, marks, host: pageHost,
      onPick(g) {
        stopPicking();
        if (!g) return;
        openTab("tree");
        choose(g);
        tree.focus();
      },
    });
    picking = started;
    pageRoot.append(started.layer);
    // The page has to be reachable, also where the panel is, and also while it has a modal dialog of its own.
    if (dialog.matches(":modal")) {
      dialog.close();
      dialog.show();
    }
    if (!link) dialog.classList.add("away");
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

  const currentDock = (): Dock => (outside.innerWidth < NARROW ? "bottom" : dock);
  const dockButton = button("Move the panel", () => {
    dock = NEXT_DOCK[dock];
    save({ dock });
    layOut();
  }, { class: "square" });
  const besideLabel = link ? "Lay the panel over the page" : "Put the page next to the panel";
  const besideButton = button(besideLabel, () => {
    save({ isOver: Boolean(link) });
    if (link) leaveFrame();
    else putBeside(true);
  }, { class: "square", "aria-label": besideLabel, title: `${besideLabel}. This loads the page again.` }, icon(link ? "over" : "beside"));
  besideButton.hidden = !link && !mayHaveStage();
  const reason = el("div", { class: "lies-over", role: "status" });
  const showReason = (): void => {
    const { whyOver } = readSaved();
    reason.hidden = Boolean(link) || !whyOver;
    if (!reason.hidden) refill(reason, el("span", {}, `The panel lies over the page. ${whyOver}`), button("Try with a frame", () => putBeside(true)));
  };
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
    dockButton.hidden = outside.innerWidth < NARROW;
    grip.setAttribute("aria-orientation", at === "bottom" ? "horizontal" : "vertical");
    const [size, most] = at === "bottom" ? [height, outside.innerHeight - 40] : [width, outside.innerWidth - 40];
    clipMarks();
    for (const [name, value] of Object.entries({ now: Math.min(size, most), min: at === "bottom" ? MIN.height : MIN.width, max: most })) grip.setAttribute(`aria-value${name}`, String(value));
  };
  /** The frames on the page end where the panel starts, and so does the page when it is next to the panel. */
  const clipMarks = (): void => {
    const { width: wide, height: high } = dialog.getBoundingClientRect();
    const room = { [currentDock()]: currentDock() === "bottom" ? high : wide };
    if (link) link.leaveRoom(room);
    else {
      marks.leaveOut(picking ? {} : room);
      keepSignClear(picking ? {} : room);
    }
  };
  const resize = (size: number): void => {
    if (currentDock() === "bottom") height = Math.round(Math.max(MIN.height, Math.min(outside.innerHeight - 40, size)));
    else width = Math.round(Math.max(MIN.width, Math.min(outside.innerWidth - 40, size)));
    layOut();
  };
  grip.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    const move = ({ clientX, clientY }: PointerEvent): void => resize({ right: outside.innerWidth - clientX, left: clientX, bottom: outside.innerHeight - clientY }[currentDock()]);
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
      el("div", { class: "tools" }, tabs, pickButton, besideButton, dockButton,
        button("Close", () => close(), { class: "square", "aria-label": "Close the panel", title: `Close (${SHORTCUT_NAME})` }, icon("close"))),
      reason,
      el("div", { class: "views" }, ...Object.values(views).map(({ element }) => element))));
  root.append(el("style", {}, PANEL_CSS + STATE_USERS_CSS), dialog);
  if (link) pageRoot.append(el("style", {}, PANEL_CSS));
  pageRoot.append(marks.layer);

  /** One in the frame does not keep people away from the panel. */
  const pageHasModal = (): boolean => !link && [...document.querySelectorAll("dialog")].some((other) => other.matches(":modal"));
  /** While the page has a modal dialog, nothing outside of it can be used, unless it is one as well. */
  const present = (): void => {
    const isModal = pageHasModal() && typeof dialog.showModal === "function";
    if (dialog.open) {
      if (dialog.matches(":modal") === isModal) return;
      dialog.close();
    }
    // A dialog takes the focus when it opens, also one that is not modal.
    const before = outside.document.activeElement as HTMLElement | null;
    if (isModal) dialog.showModal();
    else if (typeof dialog.show === "function") dialog.show();
    else dialog.setAttribute("open", "");
    if (isModal || before === host) return;
    if (before && before !== outside.document.body) before.focus({ preventScroll: true });
    else host.blur();
  };
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault(); // Escape in a modal one; handled below, where it is the same for both
  });

  // The page must not take keys or clicks for its own. Fields of the panel are not fields of the page either.
  for (const type of ["keydown", "keyup", "keypress", "input", "change", "beforeinput", "pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "touchstart", "touchend", "wheel", "focusin", "focusout", "copy", "cut", "paste"]) {
    for (const each of new Set([host, pageHost])) each.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  }
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault(); // or a dialog of the page below would close with it
    close();
  });

  const followTheme = (): void => {
    const { theme } = document.documentElement.dataset;
    for (const each of [host, pageHost]) {
      if (theme) each.dataset.theme = theme;
      else delete each.dataset.theme;
    }
    link?.setTheme(theme);
    link?.update();
  };
  const watcher = new MutationObserver(() => {
    followTheme();
    applyPageChanges(); // the app sets the direction itself when the language changes
  });
  const connect = (): void => {
    if (!pageHost.isConnected) document.documentElement.append(pageHost);
    if (link && !host.isConnected) link.connect(host, { breakpoints, switches: () => pageSwitches(link.update), toggle: () => toggle({ takeFocus: true }) });
    followTheme();
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "dir"] });
  };

  /** Puts the panel there. */
  const show = (takeFocus: boolean): void => {
    returnTo ??= focusedOnPage();
    isOpen = true;
    connect();
    present();
    layOut();
    showReason();
    recorder.start();
    writes.start();
    lines.onChange = refresh;
    void places.loadFiles();
    openTab(tab);
    outside.addEventListener("resize", layOut);
    save({ isOpen });
    onOpenChange(true);
    link?.setOpen(true);
    if (takeFocus) root.getElementById(`tab-${currentView().name}`)?.focus({ preventScroll: true });
  };
  /** The page has to load again for that. */
  const putBeside = (takesFocus: boolean): void => {
    handOver(document, { takesFocus });
    save({ isOpen: true, isBeside: true, whyOver: null, refusedAt: null });
    location.reload();
  };
  const leaveFrame = (): void => {
    handOver(document, { takesFocus: true });
    save({ isBeside: false, whyOver: null });
    outside.location.reload();
  };
  const lieOver = (whyOver: string | null, takeFocus: boolean): void => {
    save({ isBeside: false, whyOver });
    show(takeFocus);
  };
  let isAsking = false;
  /** With a frame for the page when that is possible, and otherwise over it. */
  const open = (takeFocus: boolean): void => {
    if (link || readSaved().isOver || !mayHaveStage()) return show(takeFocus);
    if (window.parent !== window) return lieOver("Another page shows this one in a frame.", takeFocus);
    const lost = whatWouldBeLost(document);
    if (lost) return lieOver(`${lost} The page has to load again to get a place next to the panel.`, takeFocus);
    if (isAsking) return;
    isAsking = true;
    // Asked before, so nothing is lost for a page that cannot be in a frame.
    void fetch(location.href, { headers: { Accept: "text/html" }, cache: "no-store" }).then(async ({ headers, body }) => {
      void body?.cancel();
      return frameBan(headers, location.origin);
    }).catch(() => null).then((ban) => {
      isAsking = false;
      if (ban) lieOver(`The page forbids frames with its header ${ban}.`, takeFocus);
      else putBeside(takeFocus);
    });
  };
  const close = (): void => {
    if (!isOpen) return;
    picking?.stop();
    picking = null;
    dialog.classList.remove("away");
    const hadFocus = outside.document.activeElement === host;
    isOpen = false;
    if (timer) clearTimeout(timer);
    timer = null;
    recorder.stop();
    writes.stop();
    marks.clear();
    keepSignClear({});
    lines.onChange = null;
    outside.removeEventListener("resize", layOut);
    // The page keeps its frame, only without anything around it. Without one it would have to load again.
    link?.setOpen(false);
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    save({ isOpen });
    onOpenChange(false);
    if (!hadFocus) return void (returnTo = null);
    if (link) window.focus();
    if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    returnTo = null;
  };
  const toggle: DevPanel["toggle"] = ({ takeFocus }) => {
    if (!isOpen) open(takeFocus);
    // The keys lead from the page to the panel first, and close it from there.
    else if (takeFocus && outside.document.activeElement !== host) {
      returnTo = focusedOnPage();
      present();
      root.getElementById(`tab-${currentView().name}`)?.focus({ preventScroll: true });
    } else close();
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
    toggle,
    restore() {
      connect();
      applyPageChanges();
      // The values of a design system are only known once the app has loaded it.
      addEventListener("load", () => setTimeout(applyPageChanges, 500), { once: true });
      const before = readSaved();
      if (!before.isOpen || isOpen) return;
      // What was in the way may be gone, such as a dialog that was open.
      if (before.whyOver && before.refusedAt !== location.pathname) return open(false);
      const over = takeOver(document, () => rootsOf().length > 0, (field) => { returnTo = field; });
      show(over?.takesFocus ?? false);
    },
    openTab(name) {
      if (views.some((view) => view.name === name)) {
        tab = name;
        save({ tab });
      }
      if (isOpen) openTab(tab);
      else open(true);
    },
    close,
  };
};
