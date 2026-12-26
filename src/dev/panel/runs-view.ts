import type { Group } from "../../runtime/composer.ts";
import { isAlive, isOwn, isShown, nameOf, ownerOf, type Shown } from "./composables.ts";
import { button, el, icon, refill } from "./elements.ts";
import { placeLink } from "./place-link.ts";
import { pointsTo, watchPointer } from "./pointed-groups.ts";
import type { Reason } from "./run-reasons.ts";
import { rateOf, type RunRecord, type RunRecorder } from "./run-recorder.ts";
import type { SourcePlaces } from "./source-places.ts";

/** From here on it is worth asking whether it has to run that often. */
const OFTEN_PER_SECOND = 10;
const MAX_ROWS = 100;

const milliseconds = (ms: number): string => (ms >= 100 ? ms.toFixed(0) : ms >= 0.05 || ms === 0 ? ms.toFixed(1) : "< 0.1");

/** In words, with the name that the state has in the code. */
export const reasonText = (reason: Reason, places: SourcePlaces): string => {
  switch (reason.kind) {
    case "new": return "It came onto the page";
    case "local": return "A static CompositionLocal around it changed";
    case "code": return "Its code changed";
    case "asked": return "It was asked to run again";
    case "argument":
      if (reason.isSame) return `Argument ${reason.name} is another object with the same content`;
      return reason.isFunction ? `Argument ${reason.name} is another function` : `Argument ${reason.name} changed`;
    case "state": {
      const { home } = reason;
      if (!home) return "A state changed";
      const start = home.local ? (home.local.madeAt?.stack && places.local(home.local.madeAt.stack)) : home.call ? places.call(home.call)?.variable : null;
      const name = [start || null, ...home.path].filter(Boolean).join(".");
      return `${name ? `State ${name}` : "A state"}${home.owner ? ` of ${home.owner}` : ""} changed`;
    }
  }
};
/** What to do about a run that was for nothing. */
const advice = (record: RunRecord): string | null => {
  const wasted = [...record.reasons.values()].find(({ reason }) => reason.kind === "argument" && reason.isSame)?.reason;
  if (wasted?.kind === "argument") return `Keep ${wasted.name} with remember(), or make it outside of the composable, and these runs go away.`;
  return null;
};

/**
 * State that is read inside of `Column(() => { ... })` runs the Column again and not the composable around it. Its content
 * is code of the app all the same, so such a run counts as one of the app.
 */
export const isRunShown = (g: Group, { readsState }: RunRecord, shown: Shown, places: SourcePlaces): boolean =>
  isShown(g, shown === "own" && readsState ? "called" : shown, places);

export interface RunsViewOptions {
  recorder: RunRecorder;
  places: SourcePlaces;
  shown(): Shown;
  isFlashing(): boolean;
  onFlashing(isFlashing: boolean): void;
  onChoose(g: Group): void;
  onHover(g: Group | null): void;
}

/** What ran since the panel opened, the most frequent first. */
export const createRunsView = ({ recorder, places, shown, isFlashing, onFlashing, onChoose, onHover }: RunsViewOptions) => {
  let sortBy: "reruns" | "own" = "reruns";
  const open = new Set<string>();
  const body = el("tbody");
  const empty = el("p", { class: "empty" }, "Nothing ran again so far. Use the page, and what runs shows up here with the reason.");
  watchPointer(body, onHover);
  const flash = el("input", { type: "checkbox", on: { change: () => onFlashing(flash.checked) } });
  flash.checked = isFlashing();

  const sorting = (label: string, by: typeof sortBy) => button(label, () => { sortBy = by; update(); }, { "data-id": `sort:${by}` });
  const heads = { reruns: el("th", { scope: "col", class: "number" }, sorting("Runs", "reruns")), own: el("th", { scope: "col", class: "number" }, sorting("ms", "own")) };
  const table = el("table", { class: "runs" }, el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Composable"), heads.reruns, heads.own)), body);

  const details = (record: RunRecord): HTMLElement => {
    const g = record.latest.deref();
    const reasons = [...record.reasons.values()].sort((a, b) => b.count - a.count);
    const hint = advice(record);
    return el("tr", { class: "why" }, el("td", { colspan: 3 },
      el("ul", {}, ...reasons.map(({ reason, count }, i) => el("li", {},
        el("span", { class: "count" }, `${count} ×`), el("span", {}, reasonText(reason, places), " ", reason.kind === "state" && reason.stack ? placeLink(places.stack(reason.stack), { id: `why:${record.id}:${i}` }) : null)))),
      hint && el("p", { class: "advice" }, hint),
      el("p", { class: "muted" },
        `${milliseconds(record.total)} ms with everything inside, ${milliseconds(record.own / Math.max(1, record.reruns + record.entered))} ms on its own per run.${record.entered ? ` It came onto the page ${record.entered === 1 ? "once" : `${record.entered} times`}.` : ""}`),
      el("div", { class: "actions" },
        g && isAlive(g) && button("Show in the tree", () => onChoose(g), { "data-id": `show:${record.id}` }),
        placeLink(places.call(record.call)?.place, { id: `call:${record.id}` }))));
  };

  const update = (): void => {
    const now = performance.now();
    const visible = [...recorder.records.values()]
      .filter((record) => {
        const g = record.latest.deref();
        return record.reruns > 0 && g !== undefined && isRunShown(g, record, shown(), places);
      })
      .sort((a, b) => b[sortBy] - a[sortBy]).slice(0, MAX_ROWS);
    for (const [by, head] of Object.entries(heads)) head.setAttribute("aria-sort", by === sortBy ? "descending" : "none");
    empty.hidden = visible.length > 0;
    table.hidden = !visible.length;
    refill(body, ...visible.flatMap((record) => {
      const isOpen = open.has(record.id);
      const rate = rateOf(record, now);
      const toggle = button(record.name, () => {
        if (isOpen) open.delete(record.id);
        else open.add(record.id);
        update();
      }, { class: "open", "data-id": `run:${record.id}`, "aria-expanded": isOpen }, icon("arrow"), record.name);
      const g = record.latest.deref();
      // The same name can stand for calls at several places.
      const isOneOfMany = visible.some((other) => other !== record && other.name === record.name);
      const owner = g && (isOneOfMany || !isOwn(g, places)) ? ownerOf(g, places) : null;
      const row = el("tr", {},
        el("th", { scope: "row" }, el("span", { class: "who" }, toggle, owner && el("span", { class: "muted" }, `in ${nameOf(owner)}`), rate >= OFTEN_PER_SECOND && el("span", { class: "often" }, `${rate} per second`))),
        el("td", { class: "number" }, String(record.reruns)), el("td", { class: "number" }, milliseconds(record.own)));
      pointsTo(row, () => record.latest.deref());
      return isOpen ? [row, details(record)] : [row];
    }));
  };

  const element = el("div", { class: "view" },
    el("div", { class: "bar" }, el("label", { class: "check" }, flash, "Flash on the page"), el("span", { class: "space" }), button("Clear", () => { recorder.clear(); update(); })),
    el("div", { class: "scroll" }, empty, table));
  return { element, update };
};
