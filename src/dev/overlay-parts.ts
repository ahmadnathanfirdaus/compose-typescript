import { openInEditor, type ErrorDetails, type ErrorPlace } from "./error-details.ts";

type Attributes = Partial<Record<"class" | "role" | "id" | "tabindex" | "type" | "aria-label" | "aria-hidden" | "aria-live" | "aria-haspopup", string>>;

/** Plain elements: a framework that is in trouble must still be able to show this. */
export const element = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Attributes = {}, ...content: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.append(...content);
  return el;
};
export const button = (text: string, onClick: () => void, attributes: Attributes = {}): HTMLButtonElement => {
  const el = element("button", { type: "button", ...attributes }, text);
  el.addEventListener("click", onClick);
  return el;
};

const codeAround = ({ code, line, caret, name }: ErrorPlace): HTMLElement => {
  const width = String(code.at(-1)!.line).length;
  const lines = element("div", { class: "lines" });
  const numbered = (number: string, text: string) => {
    const gutter = element("span", { class: "number" }, number);
    gutter.style.width = `calc(${width}ch + 1em)`;
    return [gutter, text];
  };
  for (const { line: number, text } of code) {
    const isMarked = number === line;
    lines.append(element("span", isMarked ? { class: "marked" } : {}, ...(isMarked ? [element("b", { class: "hidden" }, "Error here: ")] : []), ...numbered(String(number), text || " ")));
    // Tabs stay tabs, so that the mark stands below the right letter.
    if (isMarked && caret >= 0) lines.append(element("span", { class: "marked caret", "aria-hidden": "true" }, ...numbered("", text.slice(0, caret).replace(/[^\t]/g, " ")), element("i", {}, "^")));
  }
  return element("pre", { tabindex: "0", role: "group", "aria-label": `Code at ${name}` }, lines);
};

/** On a narrow screen the mark is often to the right of what fits. */
export const scrollToMark = (parent: HTMLElement): void => {
  const [scroller, mark] = [parent.querySelector("pre"), parent.querySelector("i")];
  if (!scroller || !mark) return;
  const distance = mark.getBoundingClientRect().right - scroller.getBoundingClientRect().right;
  if (distance > 0) scroller.scrollLeft = distance + scroller.clientWidth / 3;
};

/** Everything below the message. */
export const detailParts = (details: ErrorDetails): HTMLElement[] => {
  const { place, help, cause, composables, handledBy, stack } = details;
  const parts: HTMLElement[] = [];
  const add = (text: string | null | false, className = "") => {
    if (text) parts.push(element("p", className ? { class: className } : {}, text));
  };
  add(help);
  add(cause && `Caused by: ${cause}`);
  if (place) {
    const open = button(place.name, () => openInEditor(place), { class: "place", "aria-label": `Open ${place.name} in the editor` });
    parts.push(element("figure", {}, open, codeAround(place)));
  } else if (stack) {
    parts.push(element("pre", { class: "stack", tabindex: "0", role: "group", "aria-label": "Stack" }, stack));
  }
  add(details.package && `Thrown inside the package ${details.package}.`, "muted");
  add(composables.length > 0 && `Inside ${composables.join(" > ")}`, "muted");
  add(handledBy && `${handledBy === "boundary" ? "An ErrorBoundary shows something else" : "The error screen of the app is"} in its place.`, "muted");
  return parts;
};
