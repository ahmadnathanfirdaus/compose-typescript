import type { LogLevel } from "../../log/level.ts";
import { button, el } from "./elements.ts";
import type { KeptLine, KeptLines } from "./kept-lines.ts";
import { placeLink } from "./place-link.ts";
import type { SourcePlaces } from "./source-places.ts";
import { valueLines } from "./value-view.ts";

const LEVELS: Record<LogLevel, string> = { v: "Verbose", d: "Debug", i: "Info", w: "Warning", e: "Error" };
const ORDER = Object.keys(LEVELS) as LogLevel[];
const time = (at: number): string => {
  const date = new Date(at);
  return `${[date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, "0")).join(":")}.${String(date.getMilliseconds()).padStart(3, "0")}`;
};
const stackOf = ({ stack }: KeptLine): string => (typeof stack === "function" ? stack() : stack);

/** What Log wrote and what failed, the newest at the bottom. */
export const createLogView = (lines: KeptLines, places: SourcePlaces) => {
  let level: LogLevel = "v";
  let tag = "";
  let text = "";
  const open = new Set<string>();
  /** Lines that are drawn stay as they are, only new ones are added. */
  const drawn = new Map<number, { element: HTMLElement; hasPlace: boolean }>();

  const fits = (line: KeptLine): boolean =>
    ORDER.indexOf(line.level) >= ORDER.indexOf(level) && (!tag || line.tag === tag) && (!text || `${line.tag} ${line.message}`.toLowerCase().includes(text));

  const draw = (line: KeptLine): { element: HTMLElement; hasPlace: boolean } => {
    const { id, details, composables } = line;
    const place = stackOf(line) ? places.stack(stackOf(line)) : null;
    const redraw = () => {
      const before = drawn.get(id);
      const after = draw(line);
      before?.element.replaceWith(after.element);
      drawn.set(id, after);
    };
    const element = el("li", { class: `entry level-${line.level}` },
      el("div", { class: "head" },
        el("span", { class: "level", title: LEVELS[line.level], "aria-label": LEVELS[line.level], role: "img" }, line.level.toUpperCase()),
        button(line.tag, () => { tag = tag === line.tag ? "" : line.tag; tags.value = tag; update(); }, { class: "tag", title: `Only lines of ${line.tag}` }),
        el("time", {}, time(line.time)), placeLink(place)),
      el("p", { class: "message" }, line.message),
      composables?.length ? el("p", { class: "muted" }, `Inside ${composables.slice(-4).join(" > ")}`) : null,
      details.length ? valueLines(details.map((value, i) => ({ id: `${id}:${i}`, name: details.length > 1 ? String(i + 1) : value instanceof Error ? "error" : "detail", value })), { open, onToggle: redraw }) : null);
    return { element, hasPlace: place !== undefined };
  };

  const list = el("ol", { class: "log" });
  const empty = el("p", { class: "empty" });
  const scroll = el("div", { class: "scroll" }, empty, list);
  const tags = el("select", { "aria-label": "Tag", on: { change: () => { tag = tags.value; update(); } } });

  const updateTags = (): void => {
    const names = ["", ...new Set(lines.all.map((line) => line.tag))].sort();
    if (tags.options.length === names.length) return;
    tags.replaceChildren(...names.map((name) => el("option", { value: name }, name || "All tags")));
    tags.value = tag;
  };
  const update = (): void => {
    const isAtEnd = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 40;
    updateTags();
    const visible = lines.all.filter(fits);
    const wanted = new Set(visible.map(({ id }) => id));
    for (const [id, { element }] of drawn) {
      if (wanted.has(id)) continue;
      element.remove();
      drawn.delete(id);
    }
    let previous: HTMLElement | null = null;
    for (const line of visible) {
      let known = drawn.get(line.id);
      if (!known || !known.hasPlace) {
        const next = draw(line);
        if (known && next.hasPlace) known.element.replaceWith(next.element);
        if (!known || next.hasPlace) drawn.set(line.id, (known = next));
      }
      const { element } = known;
      if (element.previousElementSibling !== previous || element.parentElement !== list) {
        if (previous) previous.after(element);
        else list.prepend(element);
      }
      previous = element;
    }
    empty.hidden = visible.length > 0;
    empty.textContent = lines.all.length ? "No line fits these filters." : 'Nothing yet. Lines of Log.d("Cart", "added", item) and errors show up here.';
    if (isAtEnd) scroll.scrollTop = scroll.scrollHeight;
  };

  const levels = el("select", { "aria-label": "Level", on: { change: () => { level = levels.value as LogLevel; update(); } } },
    ...ORDER.map((each) => el("option", { value: each }, each === "v" ? "All levels" : each === "e" ? "Errors" : `${LEVELS[each]} and up`)));
  const search = el("input", { type: "search", placeholder: "Filter", "aria-label": "Filter the lines", spellcheck: "false", on: { input: () => { text = search.value.trim().toLowerCase(); update(); } } });
  const element = el("div", { class: "view" }, el("div", { class: "bar" }, search, levels, tags, button("Clear", () => { lines.clear(); update(); })), scroll);
  return { element, update };
};
