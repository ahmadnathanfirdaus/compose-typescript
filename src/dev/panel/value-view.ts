import { el, icon } from "./elements.ts";
import { seeValue, type Change, type Field } from "./values.ts";

export interface ValueViewOptions {
  /** Which ones are open, by their place. Kept by the caller, because the view is made anew. */
  open: Set<string>;
  onToggle(): void;
}
export interface ValueLine extends Field {
  /** Unique among the lines of a view. */
  id: string;
  /** Behind the name, such as "remember". */
  note?: string | null;
  link?: HTMLElement | null;
  /** More lines that belong to it and are not part of its value. */
  inside?: ValueLine[];
}

/** Text that somebody typed, as a value of the same kind. Undefined when it is none. */
export const parseTyped = (text: string, before: unknown): unknown => {
  if (typeof before === "string") return text;
  const number = Number(text.replace(",", "."));
  return text.trim() && Number.isFinite(number) ? number : undefined;
};

const editor = (id: string, label: string, value: string | number | boolean, change: Change): HTMLElement => {
  if (typeof value === "boolean") {
    const box = el("input", { type: "checkbox", "data-id": `edit:${id}`, "aria-label": label, on: { change: () => change(box.checked) } });
    box.checked = value;
    return el("label", { class: "check" }, box, String(value));
  }
  const text = String(value);
  const commit = (): void => {
    if (input.value === text) return;
    const next = parseTyped(input.value, value);
    input.setAttribute("aria-invalid", String(next === undefined));
    if (next === undefined) return;
    input.defaultValue = input.value;
    change(next);
  };
  const input = el("input", {
    type: "text", class: `edit ${typeof value}`, "data-id": `edit:${id}`, "aria-label": label, value: text, spellcheck: "false", autocomplete: "off",
    inputmode: typeof value === "number" ? "decimal" : undefined,
    on: {
      change: commit,
      keydown: (event) => {
        if (event.key !== "Escape" || input.value === text) return;
        event.stopPropagation(); // the panel stays open
        input.value = text;
      },
    },
  });
  input.defaultValue = text;
  input.style.width = `${Math.min(28, Math.max(5, text.length + 2))}ch`;
  return input;
};

/** Names with their values. Objects can be opened, and simple values of a state changed. */
export const valueLines = (lines: ValueLine[], options: ValueViewOptions, depth = 0): HTMLElement =>
  el("ul", { class: "values" }, ...lines.map((line) => valueLine(line, options, depth)));

const valueLine = (line: ValueLine, options: ValueViewOptions, depth: number): HTMLElement => {
  const { id, name, note, link, isGetter, inside = [] } = line;
  const seen = seeValue(line.value, line.change);
  const { plain, change } = seen;
  const canOpen = !isGetter && (seen.hasFields || inside.length > 0);
  const isOpen = canOpen && options.open.has(id);
  const toggle = (): void => {
    if (isOpen) options.open.delete(id);
    else options.open.add(id);
    options.onToggle();
  };
  const isSimple = typeof plain === "string" || typeof plain === "number" || typeof plain === "boolean";
  const label = el("span", { class: "name" }, name);
  const value = change && isSimple && !isGetter ? editor(id, name, plain, change) : el("span", { class: `value ${seen.kind}`, title: typeof plain === "string" ? plain : undefined }, isGetter ? "(getter)" : seen.text);
  return el("li", {},
    el("div", { class: "line" },
      canOpen
        ? el("button", { type: "button", class: "open", "data-id": `open:${id}`, "aria-expanded": isOpen, on: { click: toggle } }, icon("arrow"), label)
        : el("span", { class: "open" }, label),
      value,
      seen.holder && el("span", { class: "note" }, seen.holder),
      note && note !== seen.holder && el("span", { class: "note" }, note),
      link),
    isOpen && valueLines([
      ...inside.map((each) => ({ ...each, id: `${id}/${each.id}` })),
      ...(seen.hasFields ? seen.fields().map((field) => ({ ...field, id: `${id}.${field.name}` })) : []),
    ], options, depth + 1));
};
